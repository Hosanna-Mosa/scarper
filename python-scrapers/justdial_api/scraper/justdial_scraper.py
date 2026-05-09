import asyncio
import random
import re
import time
from typing import Optional, Dict
from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeout

# ══════════════════════════════════════════════════════════════════
#  SELECTORS
# ══════════════════════════════════════════════════════════════════

S = {
    "card":             'div[class*="resultbox_info"]',
    "name":             'p[class*="resultbox_title"]',
    "name_anchor":      'a[class*="resultbox_title"]',
    "address":          'ul[class*="resultbox_address"]',
    "rating":           'span[class*="rtngscount"]',
    "category":         'p[class*="resultbox_category"]',
    "website":          'a[class*="wsitlnk"]',
    "email":            'a[href^="mailto:"]',

    "breadcrumb_count": (
        'a[class*="breadcrumb_item_anchor"], '
        'li[class*="breadcrumb_item"] a, '
        'li[aria-current="page"] a, '
        'span[class*="breadcrumb"] a'
    ),

    "call_btn": (
        'div[class*="greenfill_animate"][class*="callbutton"], '
        'div[class*="callbutton"], '
        'span[class*="callcontent"], '
        'a[class*="callus"], '
        'p[class*="callus"]'
    ),

    "phone_inline": (
        'p[class*="phoneno"], '
        'span[class*="callcontent"] a, '
        'p[class*="mobilesv"], '
        'div[class*="contact_info"] p'
    ),

    "modal":       'section[id="bd_call_popup"], div[class*="jd_modal_content"]',
    "modal_phone": (
        'div[class*="font20"][class*="fw600"][class*="colorFFF"], '
        'div[class*="colorFFF"][class*="fw600"], '
        'span[class*="whitecall__icon"] + *, '
        'div[class*="popbddvn__left"] div[class*="fw600"]'
    ),
    "modal_close": (
        'div[class*="jd_modal_close"], '
        '[class*="jd_modal_close"], '
        'button[class*="close"], '
        'div[class*="modal"] [class*="close"]'
    ),
}

USER_AGENTS = [
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/123.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0"
    ),
    (
        "Mozilla/5.0 (X11; Linux x86_64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
]

# ══════════════════════════════════════════════════════════════════
#  CONSTANTS
# ══════════════════════════════════════════════════════════════════

DELAY_MIN                    = 4.0
DELAY_MAX                    = 7.0
SCROLL_PAUSE                 = 1.2
PHONE_INLINE_WAIT            = 4000
MODAL_APPEAR_WAIT            = 5000
MODAL_PHONE_RETRIES          = 2
MODAL_RETRY_WAIT             = 2.0
MIN_BETWEEN_PHONE_CLICKS     = 8.0
PHONE_CLICK_DELAY_MIN        = 1.5
PHONE_CLICK_DELAY_MAX        = 3.5
PAGES_PER_SESSION            = 3
SESSION_COOLDOWN_MIN         = 15
SESSION_COOLDOWN_MAX         = 30
NO_PHONE_LIMIT               = 5
NO_PHONE_PAUSE_MIN           = 45
NO_PHONE_PAUSE_MAX           = 90
MAX_CONSECUTIVE_ZERO_NEW     = 3
MAX_PAGES_FALLBACK           = 150


# ══════════════════════════════════════════════════════════════════
#  SCRAPER CLASS
# ══════════════════════════════════════════════════════════════════

class JustDialScraper:
    def __init__(self, city: str, urls: list, headless: bool = False):
        self.city     = city
        self.urls     = urls
        self.headless = headless
        self.status   = "idle"
        self.progress = 0
        self.results  = []          # ← always called results
        self.job_id   = None

        # Internal state
        self._best_leads          = {}   # name_key → lead dict
        self._seen_keys           = set()
        self._last_phone_click    = 0.0

    # ── Helpers ────────────────────────────────────────────────────

    def _clean(self, text: str) -> str:
        if not text:
            return ""
        return re.sub(r'\s+', ' ', text).strip()

    def _is_phone(self, text: str) -> bool:
        return bool(re.search(r'\d{6,}', text or ""))

    def _name_key(self, name: str) -> str:
        return re.sub(r'\s+', ' ', name.strip().lower())

    def _rand_delay(self, mn=DELAY_MIN, mx=DELAY_MAX):
        time.sleep(random.uniform(mn, mx))

    # ── Browser context ────────────────────────────────────────────

    async def _make_context(self, browser):
        ua = random.choice(USER_AGENTS)
        ctx = await browser.new_context(
            viewport={"width": 1440, "height": 900},
            user_agent=ua,
            locale="en-IN",
            timezone_id="Asia/Kolkata",
        )
        await ctx.route(
            re.compile(r"\.(png|jpg|jpeg|gif|webp|woff2?|ttf|eot)(\?.*)?$"),
            lambda r: r.abort()
        )
        print(f"  🌐 New context  UA: ...{ua[-60:]}")
        return ctx

    # ── Popup dismisser ────────────────────────────────────────────

    async def _dismiss_popups(self, page):
        selectors = [
            'div[class*="login"] button[class*="close"]',
            'button[class*="cls_"]',
            'span[class*="popclose"]',
            '[class*="overlay"] [class*="close"]',
            'div[class*="ns-close"]',
            '[id*="dismiss"]',
            'button[aria-label="Close"]',
        ]
        for sel in selectors:
            try:
                btn = page.locator(sel).first
                if await btn.is_visible(timeout=800):
                    await btn.click(timeout=800)
                    await asyncio.sleep(0.3)
            except Exception:
                pass
        try:
            await page.keyboard.press("Escape")
        except Exception:
            pass

    # ── Close phone modal ──────────────────────────────────────────

    async def _close_modal(self, page):
        for sel in S["modal_close"].split(", "):
            try:
                btn = page.locator(sel.strip()).first
                if await btn.is_visible(timeout=1000):
                    await btn.click(timeout=1000)
                    await asyncio.sleep(0.5)
                    return
            except Exception:
                pass
        try:
            await page.keyboard.press("Escape")
            await asyncio.sleep(0.4)
        except Exception:
            pass

    # ── Scroll ─────────────────────────────────────────────────────

    async def _scroll(self, page):
        prev = 0
        for _ in range(20):
            curr = await page.evaluate("document.body.scrollHeight")
            if curr == prev:
                break
            await page.evaluate("window.scrollBy(0, 700)")
            await asyncio.sleep(SCROLL_PAUSE)
            prev = curr
        await page.evaluate("window.scrollTo(0, 0)")
        await asyncio.sleep(0.5)

    # ── Listing count from breadcrumb ──────────────────────────────

    async def _get_total_listings(self, page) -> int:
        for sel in S["breadcrumb_count"].split(", "):
            try:
                elements = page.locator(sel.strip())
                count = await elements.count()
                for idx in range(count):
                    try:
                        txt = self._clean(await elements.nth(idx).inner_text())
                        if re.search(r'listing', txt, re.IGNORECASE):
                            m = re.search(r'(\d+)', txt.replace(",", ""))
                            if m:
                                n = int(m.group(1))
                                print(f"  📊 Breadcrumb: \"{txt}\" → target = {n}")
                                return n
                    except Exception:
                        pass
            except Exception:
                pass
        return 0

    # ── Phone extraction ───────────────────────────────────────────

    async def _get_phone(self, page, card) -> str:
        # Stage 1: already visible
        for sel in S["phone_inline"].split(", "):
            try:
                el = card.locator(sel.strip()).first
                if await el.count() > 0:
                    txt = self._clean(await el.inner_text())
                    if self._is_phone(txt):
                        return txt
            except Exception:
                pass

        for sel in S["call_btn"].split(", "):
            try:
                btn = card.locator(sel.strip()).first
                if await btn.count() > 0 and await btn.is_visible(timeout=500):
                    btn_text = self._clean(await btn.inner_text())
                    if self._is_phone(btn_text):
                        return btn_text
            except Exception:
                pass

        # Stage 2: throttle then click
        now = time.time()
        gap = now - self._last_phone_click
        if gap < MIN_BETWEEN_PHONE_CLICKS:
            await asyncio.sleep(MIN_BETWEEN_PHONE_CLICKS - gap)

        clicked = False
        for sel in S["call_btn"].split(", "):
            try:
                btn = card.locator(sel.strip()).first
                if await btn.count() > 0 and await btn.is_visible(timeout=800):
                    btn_text = self._clean(await btn.inner_text())
                    if self._is_phone(btn_text):
                        return btn_text
                    await btn.scroll_into_view_if_needed(timeout=1000)
                    await asyncio.sleep(random.uniform(PHONE_CLICK_DELAY_MIN, PHONE_CLICK_DELAY_MAX))
                    await btn.click(timeout=2000)
                    self._last_phone_click = time.time()
                    clicked = True
                    break
            except Exception:
                pass

        if not clicked:
            return ""

        # Stage 3: wait for inline phone
        await asyncio.sleep(1.5)
        for sel in S["phone_inline"].split(", "):
            try:
                el = card.locator(sel.strip()).first
                if await el.count() > 0:
                    txt = self._clean(await el.inner_text())
                    if self._is_phone(txt):
                        return txt
            except Exception:
                pass

        await asyncio.sleep(PHONE_INLINE_WAIT / 1000)
        for sel in S["phone_inline"].split(", "):
            try:
                el = card.locator(sel.strip()).first
                if await el.count() > 0:
                    txt = self._clean(await el.inner_text())
                    if self._is_phone(txt):
                        return txt
            except Exception:
                pass

        # Stage 4: modal fallback
        phone = ""
        for attempt in range(1, MODAL_PHONE_RETRIES + 1):
            try:
                modal_loc = page.locator(S["modal"]).first
                await modal_loc.wait_for(state="visible", timeout=MODAL_APPEAR_WAIT)
            except Exception:
                break

            for sel in S["modal_phone"].split(", "):
                try:
                    el = page.locator(sel.strip()).first
                    if await el.count() > 0:
                        txt = self._clean(await el.inner_text())
                        if self._is_phone(txt):
                            phone = txt
                            break
                except Exception:
                    pass

            if phone:
                break

            print(f"      ⏳ Modal phone not loaded (attempt {attempt}/{MODAL_PHONE_RETRIES})…")
            await asyncio.sleep(MODAL_RETRY_WAIT)

        await self._close_modal(page)
        return phone

    # ── Extract one card ───────────────────────────────────────────

    async def _extract_card(self, page, card, source_url: str, label: str) -> Optional[Dict]:
        name = ""
        for sel in [S["name"], S["name_anchor"], "h2", "h3"]:
            try:
                el = card.locator(sel).first
                if await el.count() > 0:
                    name = self._clean(await el.inner_text())
                    if name:
                        break
            except Exception:
                pass
        if not name:
            return None

        phone = await self._get_phone(page, card)

        address = ""
        for sel in [S["address"], 'span[class*="addr"]', 'p[class*="address"]']:
            try:
                el = card.locator(sel).first
                if await el.count() > 0:
                    address = self._clean(await el.inner_text())
                    if address:
                        break
            except Exception:
                pass

        rating = ""
        for sel in [S["rating"], 'div[class*="resultbox_rating"] span']:
            try:
                el = card.locator(sel).first
                if await el.count() > 0:
                    rating = self._clean(await el.inner_text())
                    if rating:
                        break
            except Exception:
                pass

        category = ""
        try:
            el = card.locator(S["category"]).first
            if await el.count() > 0:
                category = self._clean(await el.inner_text())
        except Exception:
            pass

        website = ""
        try:
            el = card.locator(S["website"]).first
            if await el.count() > 0:
                website = (await el.get_attribute("href")) or ""
        except Exception:
            pass

        email = ""
        try:
            el = card.locator(S["email"]).first
            if await el.count() > 0:
                href = (await el.get_attribute("href")) or ""
                email = href.replace("mailto:", "").strip()
        except Exception:
            pass

        return {
            "Salon Name":   name,
            "Phone":        phone,
            "Email":        email,
            "Website":      website,
            "Address":      address,
            "Rating":       rating,
            "Category":     category,
            "Source Query": label,
            "Source URL":   source_url,
        }

    # ── Main run ───────────────────────────────────────────────────

    async def run(self):
        self.status   = "running"
        self._best_leads = {}
        self._seen_keys  = set()

        async with async_playwright() as p:
            browser = await p.chromium.launch(
                headless=self.headless,
                args=["--no-sandbox", "--disable-blink-features=AutomationControlled"],
            )
            ctx = await self._make_context(browser)
            pg  = await ctx.new_page()
            pages_in_session = 0

            try:
                for url_idx, base_url in enumerate(self.urls):
                    label = base_url.rstrip("/").split("/")[4].replace("-", " ")
                    print(f"\n{'═'*60}")
                    print(f"  Category : {label}")
                    print(f"{'═'*60}")

                    first_url = base_url if "/page-" not in base_url else base_url
                    try:
                        await pg.goto(first_url, wait_until="domcontentloaded", timeout=35000)
                        await asyncio.sleep(random.uniform(2, 3))
                        await self._dismiss_popups(pg)
                        await asyncio.sleep(random.uniform(1, 2))
                        await self._scroll(pg)
                    except Exception as e:
                        print(f"  ❌ Failed to load first page: {e}")
                        continue

                    total_listings = await self._get_total_listings(pg)
                    use_page_limit = total_listings == 0
                    if use_page_limit:
                        print(f"  ⚠️  Could not parse listing count — fallback {MAX_PAGES_FALLBACK} pages.")
                    else:
                        print(f"  🎯 Target: {total_listings} listings")

                    salons_before   = len(self._best_leads)
                    page_num        = 1
                    consec_zero     = 0
                    consec_no_phone = 0

                    while True:
                        if use_page_limit and page_num > MAX_PAGES_FALLBACK:
                            print(f"  🛑 Fallback page limit reached.")
                            break

                        cat_new = len(self._best_leads) - salons_before
                        if not use_page_limit and cat_new >= total_listings:
                            print(f"  ✅ Target reached for [{label}].")
                            break

                        # Session rotation
                        if pages_in_session > 0 and pages_in_session % PAGES_PER_SESSION == 0:
                            cooldown = random.uniform(SESSION_COOLDOWN_MIN, SESSION_COOLDOWN_MAX)
                            print(f"\n  🔄 Rotating session… cooling down {cooldown:.0f}s")
                            await asyncio.sleep(cooldown)
                            try:
                                await pg.close()
                                await ctx.close()
                            except Exception:
                                pass
                            ctx = await self._make_context(browser)
                            pg  = await ctx.new_page()
                            pages_in_session = 0
                            print("  ✅ New session ready.")

                        url = base_url if page_num == 1 else f"{base_url.rstrip('/')}/page-{page_num}"
                        print(f"\n  Page {page_num} → {url}")
                        print(f"  Total unique so far: {len(self._best_leads)}")

                        try:
                            if page_num > 1 or pages_in_session > 0:
                                await pg.goto(url, wait_until="domcontentloaded", timeout=35000)
                                await asyncio.sleep(random.uniform(2, 3))
                                await self._dismiss_popups(pg)
                                await asyncio.sleep(random.uniform(1, 2))
                                await self._scroll(pg)

                            try:
                                await pg.wait_for_selector(S["card"], timeout=12000)
                            except PlaywrightTimeout:
                                print("  ⚠️  No cards found — possible login wall or rate limit.")
                                break

                            cards       = pg.locator(S["card"])
                            total_cards = await cards.count()
                            print(f"  Cards on page: {total_cards}")

                            if total_cards == 0:
                                print("  🛑 Zero cards — end of pagination.")
                                break

                            new_this_page = 0
                            for i in range(total_cards):
                                try:
                                    lead = await self._extract_card(pg, cards.nth(i), url, label)
                                    if not lead:
                                        continue

                                    name_key = self._name_key(lead["Salon Name"])

                                    if name_key not in self._seen_keys:
                                        self._seen_keys.add(name_key)
                                        self._best_leads[name_key] = lead
                                        new_this_page += 1
                                        action = "NEW"
                                    else:
                                        existing = self._best_leads[name_key]
                                        if lead["Phone"] and not existing["Phone"]:
                                            existing["Phone"] = lead["Phone"]
                                            self._best_leads[name_key] = existing
                                            action = "UPGRADED"
                                        else:
                                            action = "DUP"

                                    if lead["Phone"]:
                                        consec_no_phone = 0
                                    else:
                                        consec_no_phone += 1
                                        if consec_no_phone >= NO_PHONE_LIMIT:
                                            pause = random.uniform(NO_PHONE_PAUSE_MIN, NO_PHONE_PAUSE_MAX)
                                            print(f"\n  🚨 {consec_no_phone} consecutive no-phone — pausing {pause:.0f}s")
                                            await asyncio.sleep(pause)
                                            consec_no_phone = 0

                                    print(
                                        f"    [{len(self._best_leads):03d}] "
                                        f"{lead['Salon Name'][:28]:<28}  "
                                        f"{(lead['Phone'] or 'no phone'):<15}  "
                                        f"{action}"
                                    )
                                except Exception as e:
                                    print(f"    Card {i} error: {e}")

                            # Sync results list
                            self.results = list(self._best_leads.values())
                            self.progress = int(((url_idx + 1) / len(self.urls)) * 100)

                            pages_in_session += 1

                            if new_this_page == 0:
                                consec_zero += 1
                                if consec_zero >= MAX_CONSECUTIVE_ZERO_NEW:
                                    print(f"  🛑 {consec_zero} consecutive zero-new pages — stopping [{label}].")
                                    break
                            else:
                                consec_zero = 0

                            page_num += 1
                            time.sleep(random.uniform(DELAY_MIN, DELAY_MAX))

                        except Exception as e:
                            print(f"  Page error: {e}")
                            page_num += 1
                            continue

            except Exception as fatal:
                print(f"\n  💥 Fatal error: {fatal}")
                self.status = "failed"
            finally:
                try:
                    await pg.close()
                except Exception:
                    pass
                try:
                    await ctx.close()
                except Exception:
                    pass
                try:
                    await browser.close()
                except Exception:
                    pass

        # Final sync
        self.results = list(self._best_leads.values())
        if self.status != "failed":
            self.status = "done"
        print(f"\n  ✅ Scrape complete. {len(self.results)} unique results.")