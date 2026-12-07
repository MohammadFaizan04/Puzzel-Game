/**
 * Non-Intrusive Modular Advertising & Monetization Architecture
 *
 * Design Guarantees:
 * - Zero fake ads or dummy placeholder ad networks.
 * - Never interrupts active gameplay ('play', 'setup', 'upload' views are blocked from banners).
 * - Supports pluggable providers: Web (AdSense / GPT / custom script) or Native (Capacitor AdMob).
 *   Note: Android TWA uses Chrome Custom Tabs and does not expose native AdMob SDK directly;
 *   for native AdMob on Android, wrap with Capacitor and register a Capacitor AdMob adapter here.
 */
const BLOCKED_BANNER_VIEWS = new Set(['play', 'setup', 'upload']);

export class AdsManager {
    constructor({ consentGranted = true } = {}) {
        this.consentGranted = consentGranted;
        this.provider = null;
        this.bannerSlotEl = null;
    }

    setConsent(granted) {
        this.consentGranted = Boolean(granted);
        if (!this.consentGranted && this.bannerSlotEl) {
            this.hideBanner();
        }
    }

    /**
     * Register a real ad provider adapter:
     * {
     *   name: 'adsense' | 'capacitor-admob',
     *   showBanner(containerEl, context) {},
     *   hideBanner(containerEl) {},
     *   showRewardedHint() { return Promise.resolve({ rewarded: true }); }
     * }
     */
    registerProvider(adapter) {
        this.provider = adapter;
    }

    canShowBanner(viewName) {
        if (!this.consentGranted) return false;
        if (!this.provider) return false;
        if (BLOCKED_BANNER_VIEWS.has(viewName)) return false;
        return true;
    }

    syncViewBanner(viewName, slotEl) {
        if (slotEl) this.bannerSlotEl = slotEl;
        if (!this.bannerSlotEl) return;

        if (this.canShowBanner(viewName) && typeof this.provider.showBanner === 'function') {
            this.bannerSlotEl.hidden = false;
            this.provider.showBanner(this.bannerSlotEl, { view: viewName });
        } else {
            this.hideBanner();
        }
    }

    hideBanner() {
        if (!this.bannerSlotEl) return;
        this.bannerSlotEl.hidden = true;
        if (this.provider && typeof this.provider.hideBanner === 'function') {
            this.provider.hideBanner(this.bannerSlotEl);
        }
    }

    /**
     * Optional rewarded-hint hook:
     * - If a real rewarded ad provider is registered and consented, runs it first.
     * - Otherwise grants the hint immediately without blocking gameplay.
     */
    async requestHintReward() {
        if (this.consentGranted && this.provider && typeof this.provider.showRewardedHint === 'function') {
            try {
                return await this.provider.showRewardedHint();
            } catch {
                return { rewarded: false };
            }
        }
        return { rewarded: true, free: true };
    }
}
