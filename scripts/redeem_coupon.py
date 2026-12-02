#!/usr/bin/env python3
"""
Kingdom Story Gift Coupon Redeemer v2.0 (Pure HTTP, Zero Dependencies)

Submits gift codes directly to `https://coupon.kingdom-story.com/register-coupon`
using Python's standard library (no Selenium / Chrome required), validates configured
servers in `servers.json` against the live website, and writes a clean summary table
to `$GITHUB_STEP_SUMMARY` when running on GitHub Actions.
"""

from __future__ import annotations

import argparse
import http.cookiejar
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONFIG_PATH = REPO_ROOT / "servers.json"

BASE_URL = "https://coupon.kingdom-story.com"
PAGE_URL = f"{BASE_URL}/lang/zh-TW"
REDEEM_URL = f"{BASE_URL}/register-coupon"
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

# Official result codes from https://coupon.kingdom-story.com/lang/zh-TW
RESULT_CODES: dict[int, tuple[str, str]] = {
    0: ("success", "道具已發送，請於遊戲內信箱確認"),
    11: ("error", "語言錯誤"),
    21: ("invalid_server", "伺服器錯誤（無效 server ID）"),
    31: ("invalid_account", "主公名稱輸入錯誤（找不到此帳號）"),
    32: ("invalid_account", "該帳戶已退出"),
    72: ("already_used", "已使用過的虛寶序號"),
    81: ("already_used", "已使用過同類序號（無更多兌換碼）"),
    82: ("coupon_invalid", "兌換碼已過期"),
    84: ("coupon_invalid", "錯誤的虛寶序號"),
    98: ("error", "存取路徑錯誤（需重新取得頁面 Cookie）"),
    99: ("error", "其他未知錯誤"),
}

STATUS_ICONS: dict[str, str] = {
    "success": "✅ 成功",
    "already_used": "⚠️ 已領過",
    "invalid_account": "❌ 無效帳號",
    "invalid_server": "❌ 伺服器無效",
    "coupon_invalid": "⛔ 序號無效/過期",
    "error": "❗ 失敗",
}


@dataclass
class RedeemResult:
    server_key: str
    server_id: str
    server_label: str
    monarch: str
    code: int | None
    status: str
    message: str


class CouponClient:
    def __init__(self, timeout: float = 15.0) -> None:
        self.timeout = timeout
        self.cookie_jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookie_jar)
        )

    def fetch_page_and_live_servers(self) -> dict[str, str]:
        """GET the zh-TW coupon page to initialize cookies and parse live server IDs."""
        req = urllib.request.Request(
            PAGE_URL,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
            },
        )
        with self.opener.open(req, timeout=self.timeout) as resp:
            html = resp.read().decode("utf-8", errors="replace")

        live_servers: dict[str, str] = {}
        ul_match = re.search(
            r'<ul[^>]*data-type="server"[^>]*>(.*?)</ul>',
            html,
            flags=re.DOTALL | re.IGNORECASE,
        )
        if ul_match:
            for sid, label in re.findall(
                r'<li[^>]*data-value="([^"]+)"[^>]*>(.*?)</li>',
                ul_match.group(1),
                flags=re.DOTALL | re.IGNORECASE,
            ):
                clean_label = re.sub(r"<[^>]+>", "", label).strip()
                live_servers[sid.strip()] = clean_label
        return live_servers

    def submit_coupon(
        self,
        server_id: str,
        monarch: str,
        coupon_code: str,
        max_retries: int = 2,
    ) -> tuple[int | None, str, str]:
        payload = urllib.parse.urlencode(
            {
                "server": server_id,
                "monarch": monarch,
                "serialcode": coupon_code,
            }
        ).encode("utf-8")

        last_err = ""
        for attempt in range(1, max_retries + 1):
            req = urllib.request.Request(
                REDEEM_URL,
                data=payload,
                method="POST",
                headers={
                    "User-Agent": USER_AGENT,
                    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                    "Accept": "application/json, text/javascript, */*; q=0.01",
                    "Origin": BASE_URL,
                    "Referer": PAGE_URL,
                    "X-Requested-With": "XMLHttpRequest",
                },
            )
            try:
                with self.opener.open(req, timeout=self.timeout) as resp:
                    raw = resp.read().decode("utf-8", errors="replace").strip()
                data = json.loads(raw)
                raw_code = data.get("code")
                code = int(raw_code) if raw_code is not None else 99
                if code == 98 and attempt < max_retries:
                    self.fetch_page_and_live_servers()
                    time.sleep(0.5)
                    continue
                status, default_msg = RESULT_CODES.get(
                    code, ("error", f"未知回傳碼 ({code})")
                )
                msg = str(data.get("message") or default_msg)
                return code, status, msg
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError) as exc:
                last_err = str(exc)
                if attempt < max_retries:
                    time.sleep(1.5 * attempt)
                    continue
                return None, "error", f"請求失敗：{last_err}"

        return None, "error", f"請求失敗：{last_err}"


def load_servers_config(config_path: Path) -> dict[str, dict]:
    if not config_path.is_file():
        raise FileNotFoundError(f"找不到伺服器設定檔：{config_path}")
    data = json.loads(config_path.read_text(encoding="utf-8"))
    servers = data.get("servers")
    if not isinstance(servers, dict):
        raise ValueError(f"{config_path} 格式錯誤：缺少 servers 物件")
    return servers


def resolve_target_servers(
    all_servers: dict[str, dict],
    requested_raw: str | None,
) -> list[tuple[str, dict]]:
    if not requested_raw or not requested_raw.strip():
        return [
            (key, cfg)
            for key, cfg in all_servers.items()
            if cfg.get("enabled", True) and cfg.get("ids")
        ]

    tokens = [tok.strip() for tok in requested_raw.split(",") if tok.strip()]
    key_lookup = {k.lower(): k for k in all_servers}
    id_lookup = {str(cfg.get("server_id", "")).strip(): k for k, cfg in all_servers.items()}

    selected: list[tuple[str, dict]] = []
    seen: set[str] = set()
    for tok in tokens:
        matched_key = key_lookup.get(tok.lower()) or id_lookup.get(tok)
        if not matched_key:
            print(f"⚠️  找不到指定伺服器 `{tok}`，略過。", flush=True)
            continue
        if matched_key in seen:
            continue
        seen.add(matched_key)
        selected.append((matched_key, all_servers[matched_key]))
    return selected


def build_summary_markdown(
    coupon_code: str,
    dry_run: bool,
    live_servers: dict[str, str],
    all_servers: dict[str, dict],
    results: list[RedeemResult],
    aborted_reason: str | None,
) -> str:
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    lines: list[str] = [
        "## 🎫 Kingdom Story 序號兌換報告（v2 Fast HTTP）",
        "",
        f"- **序號：** `{coupon_code}`" + ("（Dry-run 測試模式）" if dry_run else ""),
        f"- **執行時間：** {now_str}",
        "",
    ]

    # Live server comparison
    lines.append("### 🌐 線上伺服器狀態檢查")
    if live_servers:
        configured_by_id = {
            str(cfg.get("server_id")): (key, cfg) for key, cfg in all_servers.items()
        }
        lines.extend(
            [
                "",
                "| Server ID | 官網名稱 | 本地設定 Key | 帳號數 | 狀態 |",
                "| :---: | :--- | :---: | :---: | :--- |",
            ]
        )
        for sid, live_name in live_servers.items():
            if sid in configured_by_id:
                key, cfg = configured_by_id[sid]
                state = "✅ 啟用" if cfg.get("enabled", True) else "⏸️ 停用"
                count = len(cfg.get("ids") or [])
                lines.append(f"| `{sid}` | {live_name} | `{key}` | {count} | {state} |")
            else:
                lines.append(f"| `{sid}` | {live_name} | — | 0 | 🆕 官網新增（尚未設定） |")

        missing_ids = [
            (key, cfg)
            for key, cfg in all_servers.items()
            if str(cfg.get("server_id")) not in live_servers
        ]
        for key, cfg in missing_ids:
            sid = cfg.get("server_id")
            name = cfg.get("name_zh") or cfg.get("name_en") or key
            lines.append(
                f"| `{sid}` | {name} | `{key}` | {len(cfg.get('ids') or [])} | ⚠️ 官網已找不到此伺服器 |"
            )
    else:
        lines.append("_無法從官網解析線上伺服器清單。_")
    lines.append("")

    if dry_run:
        lines.append("> ℹ️ 本次為 `dry_run` 模式，未實際送出任何序號兌換請求。")
        return "\n".join(lines) + "\n"

    if aborted_reason:
        lines.extend([f"> ⛔ **已提前中止剩餘兌換：** {aborted_reason}", ""])

    counts = {
        "success": sum(1 for r in results if r.status == "success"),
        "already_used": sum(1 for r in results if r.status == "already_used"),
        "invalid_account": sum(1 for r in results if r.status == "invalid_account"),
        "other_error": sum(
            1
            for r in results
            if r.status not in ("success", "already_used", "invalid_account")
        ),
    }

    lines.extend(
        [
            "### 📊 統計總覽",
            "",
            f"| ✅ 成功 | ⚠️ 已領過 | ❌ 無效帳號 | ❗ 其他錯誤 | 總計 |",
            "| :---: | :---: | :---: | :---: | :---: |",
            f"| **{counts['success']}** | {counts['already_used']} | {counts['invalid_account']} | {counts['other_error']} | {len(results)} |",
            "",
        ]
    )

    invalid_accounts = [r for r in results if r.status == "invalid_account"]
    if invalid_accounts:
        lines.extend(["### 🧹 偵測到無效帳號（建議從 `servers.json` 檢查或移除）", ""])
        for r in invalid_accounts:
            lines.append(
                f"- `{r.server_key}`（{r.server_label}）：`{r.monarch}` — {r.message}（code `{r.code}`）"
            )
        lines.append("")

    lines.extend(
        [
            "### 📋 各帳號兌換明細",
            "",
            "| 伺服器 | 主公名稱 | 結果 | 訊息 | Code |",
            "| :--- | :--- | :--- | :--- | :---: |",
        ]
    )
    for r in results:
        icon = STATUS_ICONS.get(r.status, "❗ 失敗")
        code_str = f"`{r.code}`" if r.code is not None else "—"
        safe_monarch = r.monarch.replace("|", "\\|")
        safe_msg = r.message.replace("|", "\\|")
        lines.append(
            f"| `{r.server_key}` ({r.server_label}) | {safe_monarch} | {icon} | {safe_msg} | {code_str} |"
        )
    lines.append("")
    return "\n".join(lines)


def write_github_summary(markdown: str) -> None:
    summary_file = os.getenv("GITHUB_STEP_SUMMARY", "").strip()
    if not summary_file:
        return
    with open(summary_file, "a", encoding="utf-8") as fh:
        fh.write(markdown)
        fh.write("\n")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Kingdom Story Gift Coupon Redeemer v2.0 (Pure HTTP)"
    )
    parser.add_argument(
        "coupon_code",
        nargs="?",
        default=os.getenv("COUPON_CODE", "").strip(),
        help="要兌換的虛寶序號（亦可透過 COUPON_CODE 環境變數提供）",
    )
    parser.add_argument(
        "--servers",
        default=os.getenv("SERVERS", "").strip(),
        help="指定伺服器代碼（以逗號分隔，例如 US,JP；留空則跑全部已啟用伺服器）",
    )
    parser.add_argument(
        "--config",
        type=Path,
        default=DEFAULT_CONFIG_PATH,
        help=f"伺服器設定檔路徑（預設：{DEFAULT_CONFIG_PATH.name}）",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.35,
        help="每筆兌換請求間隔秒數（預設：0.35）",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        default=os.getenv("DRY_RUN", "").lower() in {"1", "true", "yes"},
        help="只檢查官網伺服器清單與設定檔，不實際送出兌換",
    )
    parser.add_argument(
        "--no-fail-fast",
        action="store_true",
        help="即使回傳序號無效(84)或過期(82)，仍繼續跑完所有帳號",
    )
    return parser.parse_args()


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(line_buffering=True)

    args = parse_args()
    coupon_code = (args.coupon_code or "").strip()
    if not args.dry_run and not coupon_code:
        print("❌ 請提供虛寶序號（參數或 COUPON_CODE 環境變數）。", file=sys.stderr)
        return 1

    all_servers = load_servers_config(args.config)
    targets = resolve_target_servers(all_servers, args.servers)

    print("=" * 64)
    print("🎫 Kingdom Story Coupon Redeemer v2.0 (Pure HTTP)")
    print(f"   Coupon: {coupon_code or '(dry-run)'} | Dry-run: {args.dry_run}")
    print(f"   Target servers: {', '.join(k for k, _ in targets) or '(none)'}")
    print("=" * 64)

    client = CouponClient()
    print(f"🌐 連線官網 {PAGE_URL} 取得 Session 與最新伺服器清單...")
    try:
        live_servers = client.fetch_page_and_live_servers()
    except Exception as exc:
        print(f"❌ 無法連線官網：{exc}", file=sys.stderr)
        return 1

    print("📡 官網目前線上伺服器：")
    for sid, name in live_servers.items():
        print(f"   - [{sid}] {name}")

    results: list[RedeemResult] = []
    aborted_reason: str | None = None

    if not args.dry_run:
        if not targets:
            print("⚠️  沒有符合條件的啟用伺服器或帳號。")
        else:
            stop_all = False
            for server_key, cfg in targets:
                if stop_all:
                    break
                server_id = str(cfg["server_id"])
                server_label = cfg.get("name_zh") or cfg.get("name_en") or server_key
                ids = cfg.get("ids") or []
                if live_servers and server_id not in live_servers:
                    print(
                        f"\n⚠️  跳過 {server_key} (ID={server_id}, {server_label})：官網已找不到此伺服器！"
                    )
                    for monarch in ids:
                        results.append(
                            RedeemResult(
                                server_key=server_key,
                                server_id=server_id,
                                server_label=server_label,
                                monarch=monarch,
                                code=21,
                                status="invalid_server",
                                message="官網目前無此伺服器 ID",
                            )
                        )
                    continue

                print(f"\n🏰 [{server_key}] {server_label} (server_id={server_id}, 共 {len(ids)} 個帳號)")
                for monarch in ids:
                    code, status, msg = client.submit_coupon(
                        server_id=server_id,
                        monarch=monarch,
                        coupon_code=coupon_code,
                    )
                    icon = STATUS_ICONS.get(status, "❗")
                    print(f"   {icon} {monarch} -> {msg} (code={code})")
                    results.append(
                        RedeemResult(
                            server_key=server_key,
                            server_id=server_id,
                            server_label=server_label,
                            monarch=monarch,
                            code=code,
                            status=status,
                            message=msg,
                        )
                    )
                    if status == "coupon_invalid" and not args.no_fail_fast:
                        aborted_reason = f"{msg}（code `{code}`）"
                        print(f"\n⛔ 偵測到 {aborted_reason}，提前結束以免浪費剩餘請求。")
                        stop_all = True
                        break
                    if args.delay > 0:
                        time.sleep(args.delay)

    summary_md = build_summary_markdown(
        coupon_code=coupon_code or "(dry-run)",
        dry_run=args.dry_run,
        live_servers=live_servers,
        all_servers=all_servers,
        results=results,
        aborted_reason=aborted_reason,
    )
    write_github_summary(summary_md)

    print("\n" + "=" * 64)
    if args.dry_run:
        print("✅ Dry-run 檢查完成！")
        return 0

    success_cnt = sum(1 for r in results if r.status == "success")
    used_cnt = sum(1 for r in results if r.status == "already_used")
    bad_acc_cnt = sum(1 for r in results if r.status == "invalid_account")
    err_cnt = len(results) - success_cnt - used_cnt - bad_acc_cnt
    print(
        f"🎉 完成：成功 {success_cnt}｜已領過 {used_cnt}｜無效帳號 {bad_acc_cnt}｜其他錯誤 {err_cnt}"
    )
    print("=" * 64)

    # Return non-zero only if the coupon itself was invalid/expired or everything failed with network/system errors
    if aborted_reason:
        return 1
    if results and err_cnt == len(results):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
