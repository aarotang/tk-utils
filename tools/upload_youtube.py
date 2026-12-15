#!/usr/bin/env python3
"""
One-Click YouTube Uploader for Kingdom Story (三國萌萌打) PvP videos.

Features:
- Resumable chunked upload (8 MB chunks, supports large 300 MB+ screen recordings)
- Automatic retry on transient HTTP / network errors
- Custom 1280x720 thumbnail upload (PNG/JPG)
- Defaults to Gaming category (20) and 'unlisted' privacy for safe review first
- Stores OAuth secrets & tokens outside git in ~/.config/tk-utils-youtube/

Usage:
  # 1. One-time OAuth login (opens browser once):
  python3 tools/upload_youtube.py --auth-only --client-secret ~/Downloads/client_secret_xxx.json

  # 2. Upload video + title + description + thumbnail:
  python3 tools/upload_youtube.py \\
    --video /tmp/ks_new1.mp4 \\
    --title "《Kingdom Story 三國萌萌打》《孫權篇》... ft. 一股清流" \\
    --description-file /tmp/desc.txt \\
    --thumbnail /path/to/thumb.png \\
    --tags "Kingdom Story,三國萌萌打,孫權,李牧,PVP實戰" \\
    --privacy unlisted
"""

import argparse
import http.client
import os
import random
import shutil
import sys
import time
from pathlib import Path

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
]

CONFIG_DIR = Path.home() / ".config" / "tk-utils-youtube"
DEFAULT_SECRET_PATH = CONFIG_DIR / "client_secret.json"
DEFAULT_TOKEN_PATH = CONFIG_DIR / "token.json"

RETRIABLE_STATUS_CODES = [500, 502, 503, 504]
RETRIABLE_EXCEPTIONS = (
    IOError,
    http.client.NotConnected,
    http.client.IncompleteRead,
    http.client.ImproperConnectionState,
    http.client.CannotSendRequest,
    http.client.CannotSendHeader,
    http.client.ResponseNotReady,
    http.client.BadStatusLine,
)
MAX_RETRIES = 8


def ensure_config_dir():
    CONFIG_DIR.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(CONFIG_DIR, 0o700)
    except OSError:
        pass


def get_authenticated_service(client_secret_arg: str | None = None):
    ensure_config_dir()

    if client_secret_arg:
        src = Path(client_secret_arg).expanduser().resolve()
        if not src.exists():
            sys.exit(f"❌ 找不到 client_secret 檔案：{src}")
        if src != DEFAULT_SECRET_PATH:
            shutil.copy2(src, DEFAULT_SECRET_PATH)
            try:
                os.chmod(DEFAULT_SECRET_PATH, 0o600)
            except OSError:
                pass
            print(f"✅ 已安全保存 OAuth 憑證至：{DEFAULT_SECRET_PATH}")

    creds = None
    if DEFAULT_TOKEN_PATH.exists():
        creds = Credentials.from_authorized_user_file(str(DEFAULT_TOKEN_PATH), SCOPES)

    if not creds or not creds.valid:
        refreshed = False
        if creds and creds.expired and creds.refresh_token:
            print("🔄 正在自動更新 YouTube OAuth Token...")
            try:
                creds.refresh(Request())
                refreshed = True
            except Exception as exc:
                print(f"⚠️ 舊 Token 已過期或失效（{exc}），改啟動瀏覽器重新授權...")
                creds = None
        if not refreshed:
            if not DEFAULT_SECRET_PATH.exists():
                sys.exit(
                    f"❌ 尚未設定 OAuth 憑證！\n"
                    f"請先把從 Google Cloud Console 下載的 JSON 憑證放到：\n"
                    f"  {DEFAULT_SECRET_PATH}\n"
                    f"或執行時加上：--client-secret ~/Downloads/client_secret_xxx.json"
                )
            flow = InstalledAppFlow.from_client_secrets_file(str(DEFAULT_SECRET_PATH), SCOPES)
            print("🌐 即將開啟瀏覽器進行一次性 YouTube 授權登入...")
            creds = flow.run_local_server(port=0)

        DEFAULT_TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")
        try:
            os.chmod(DEFAULT_TOKEN_PATH, 0o600)
        except OSError:
            pass
        print(f"✅ YouTube 授權完成！Token 已安全存於：{DEFAULT_TOKEN_PATH}")

    return build("youtube", "v3", credentials=creds)


def resumable_upload(request):
    response = None
    error = None
    retry = 0
    while response is None:
        try:
            status, response = request.next_chunk()
            if status:
                pct = int(status.progress() * 100)
                print(f"⬆️  上傳進度：{pct:3d}%", flush=True)
            if response is not None:
                if "id" in response:
                    return response
                sys.exit(f"❌ 上傳回傳異常：{response}")
        except HttpError as e:
            if e.resp.status in RETRIABLE_STATUS_CODES:
                error = f"HTTP {e.resp.status}: {e.content}"
            else:
                raise
        except RETRIABLE_EXCEPTIONS as e:
            error = f"暫時性網路錯誤：{e}"

        if error is not None:
            retry += 1
            if retry > MAX_RETRIES:
                sys.exit(f"❌ 重試超過 {MAX_RETRIES} 次仍失敗：{error}")
            sleep_sec = random.uniform(1, 2 ** min(retry, 5))
            print(f"⚠️  {error} — {sleep_sec:.1f} 秒後第 {retry} 次重試...", flush=True)
            time.sleep(sleep_sec)
            error = None


def upload_video(youtube, args):
    video_path = Path(args.video).expanduser().resolve()
    if not video_path.exists():
        sys.exit(f"❌ 找不到影片檔案：{video_path}")

    description = args.description or ""
    if args.description_file:
        desc_path = Path(args.description_file).expanduser().resolve()
        if not desc_path.exists():
            sys.exit(f"❌ 找不到簡介檔案：{desc_path}")
        description = desc_path.read_text(encoding="utf-8")

    tags = [t.strip() for t in (args.tags or "").split(",") if t.strip()]

    body = {
        "snippet": {
            "title": args.title,
            "description": description,
            "tags": tags,
            "categoryId": str(args.category),
            "defaultLanguage": "zh-Hant",
            "defaultAudioLanguage": "zh-Hant",
        },
        "status": {
            "privacyStatus": args.privacy,
            "selfDeclaredMadeForKids": False,
        },
    }

    size_mb = video_path.stat().st_size / (1024 * 1024)
    print(f"🎬 開始上傳影片：{video_path.name} ({size_mb:.1f} MB)")
    print(f"   標題：{args.title}")
    print(f"   隱私：{args.privacy} | 分類：Gaming ({args.category})")

    media = MediaFileUpload(
        str(video_path),
        chunksize=8 * 1024 * 1024,  # 8 MB resumable chunks
        resumable=True,
        mimetype="video/*",
    )
    request = youtube.videos().insert(
        part="snippet,status",
        body=body,
        media_body=media,
    )
    response = resumable_upload(request)
    video_id = response["id"]
    url = f"https://youtu.be/{video_id}"
    studio_url = f"https://studio.youtube.com/video/{video_id}/edit"
    print(f"🎉 影片上傳完成！Video ID: {video_id}")
    print(f"   觀看連結：{url}")
    print(f"   後台編輯：{studio_url}")

    if args.thumbnail:
        thumb_path = Path(args.thumbnail).expanduser().resolve()
        if not thumb_path.exists():
            print(f"⚠️  找不到封面圖：{thumb_path}（已略過封面設定）")
        else:
            print(f"🖼️  正在設定自訂封面圖：{thumb_path.name}...")
            try:
                youtube.thumbnails().set(
                    videoId=video_id,
                    media_body=MediaFileUpload(str(thumb_path)),
                ).execute()
                print("✅ 自訂封面圖設定完成！")
            except HttpError as e:
                print(
                    f"⚠️  封面圖設定失敗（若頻道尚未完成手機驗證，YouTube 會鎖住自訂縮圖）：\n   {e}"
                )

    return video_id


def main():
    parser = argparse.ArgumentParser(
        description="Kingdom Story 一鍵 YouTube 影片＋封面圖上傳工具"
    )
    parser.add_argument("--auth-only", action="store_true", help="僅執行一次性 OAuth 授權登入測試")
    parser.add_argument("--client-secret", help="Google Cloud OAuth client_secret.json 路徑")
    parser.add_argument("--video", help="本機影片路徑（如 /tmp/ks_new1.mp4）")
    parser.add_argument("--title", help="YouTube 影片標題")
    parser.add_argument("--description", default="", help="YouTube 影片簡介文字")
    parser.add_argument("--description-file", help="從文字檔讀取影片簡介")
    parser.add_argument("--thumbnail", help="1280x720 自訂封面圖路徑（PNG/JPG）")
    parser.add_argument("--tags", default="Kingdom Story,三國萌萌打,PVP實戰", help="逗號分隔標籤")
    parser.add_argument(
        "--privacy",
        choices=["unlisted", "private", "public"],
        default="unlisted",
        help="預設 unlisted（不公開），方便先確認再公開",
    )
    parser.add_argument("--category", default="20", help="YouTube 分類 ID（預設 20 = 遊戲 Gaming）")

    args = parser.parse_args()
    youtube = get_authenticated_service(args.client_secret)

    if args.auth_only:
        ch = youtube.channels().list(part="snippet", mine=True).execute()
        items = ch.get("items", [])
        if items:
            print(f"📺 已成功連線到你的 YouTube 頻道：{items[0]['snippet']['title']}")
        else:
            print("✅ OAuth 授權成功（尚未建立公開頻道或無頻道資料）")
        return

    if not args.video or not args.title:
        parser.error("上傳影片時必須提供 --video 與 --title（或改用 --auth-only 進行授權）")

    upload_video(youtube, args)


if __name__ == "__main__":
    main()
