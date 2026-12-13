(() => {
  'use strict';

  // === SECTION: Tracking Parameter Rules ===

  const UNIVERSAL_TRACKING_PARAMS = new Set([
    'fbclid', 'fb_action_ids', 'fb_action_types', 'fb_source', 'fb_ref', 'mibextid',
    'gclid', 'gclsrc', 'dclid', 'gbraid', 'wbraid', 'srsltid',
    'msclkid', 'twclid', 'li_fat_id', 'ttclid', 'yclid', 'ymclid', 'rb_clickid',
    'irclickid', 'wickedid', 'epik', 'ScCid', 'rdt_cid',
    'mc_cid', 'mc_eid', '_hsenc', '_hsmi', 'hsCtaTracking', 'mkt_tok',
    'vero_id', 'vero_conv', 'oly_enc_id', 'oly_anon_id', '_openstat',
    'nr_email_referer', 'trk_contact', 'trk_msg', 'trk_module', 'trk_sid',
    '_bhlid', 'ck_subscriber_id', 'brid',
    'icid', 's_kwcid', 'ref_src', 'ref_url',
    'guccounter', 'guce_referrer', 'guce_referrer_sig',
  ]);

  const UNIVERSAL_TRACKING_PREFIXES = ['utm_', 'ga_', 'hsa_', 'mtm_', 'pk_', 'piwik_', 'pf_rd_', 'pd_rd_'];

  const DOMAIN_TRACKING_PARAMS = [
    [/^(www\.|mobile\.)?(x|twitter)\.com$/i, new Set(['a', 's', 't', 'cxt', 'cn', 'mx'])],
    [/^(www\.|m\.)?youtube\.com$|^youtu\.be$/i, new Set(['si', 'pp', 'feature'])],
    [/^(www\.)?instagram\.com$/i, new Set(['igsh', 'igshid'])],
    [/^open\.spotify\.com$/i, new Set(['si', 'nd', 'dl_branch'])],
    [/^(www\.|vm\.|vt\.)?tiktok\.com$/i, new Set(['_t', '_r', 'is_from_webapp', 'sender_device', 'sender_web_id'])],
    [/^(www\.|old\.)?reddit\.com$/i, new Set(['share_id'])],
    [/^(www\.)?threads\.(net|com)$/i, new Set(['xmt', 'slof'])],
    [/^(www\.)?amazon\.[a-z.]+$/i, new Set(['tag', 'linkCode', 'linkId', 'ref_', 'ascsubtag', 'dib', 'dib_tag', 'sp_csd'])],
  ];

  // === SECTION: URL Cleaner ===

  function cleanTrackingUrl(text) {
    const trimmed = typeof text === 'string' ? text.trim() : '';
    if (!/^https?:\/\//i.test(trimmed)) return text;
    try {
      const u = new URL(trimmed);
      let domainSet = null;
      for (const [re, set] of DOMAIN_TRACKING_PARAMS) {
        if (re.test(u.hostname)) {
          domainSet = set;
          break;
        }
      }
      for (const key of Array.from(u.searchParams.keys())) {
        if (
          UNIVERSAL_TRACKING_PARAMS.has(key) ||
          UNIVERSAL_TRACKING_PREFIXES.some((p) => key.startsWith(p)) ||
          (domainSet && domainSet.has(key))
        ) {
          u.searchParams.delete(key);
        }
      }
      return u.toString();
    } catch {
      return text;
    }
  }

  globalThis.BarefeedUrlCleaner = { cleanTrackingUrl };
})();
