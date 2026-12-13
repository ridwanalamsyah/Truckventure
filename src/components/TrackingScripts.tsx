import React from "react";
import Script from "next/script";
import { readDb } from "@/lib/store";

export async function TrackingScripts() {
  const { site_settings } = await readDb();
  // IDs go into inline scripts: anything but letters, digits and dashes is dropped
  const safe = (v?: string) => (v && /^[A-Za-z0-9-]{1,40}$/.test(v) ? v : "");
  const meta_pixel_id = safe(site_settings.meta_pixel_id);
  const tiktok_pixel_id = safe(site_settings.tiktok_pixel_id);
  const ga4_id = safe(site_settings.ga4_id);

  return (
    <>
      {ga4_id && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4_id)}`}
            strategy="afterInteractive"
          />
          <Script id="tv-ga4" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${ga4_id.replace(/'/g, "")}');`}
          </Script>
        </>
      )}

      {meta_pixel_id && (
        <Script id="tv-meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${meta_pixel_id.replace(/'/g, "")}');
fbq('track', 'PageView');`}
        </Script>
      )}

      {tiktok_pixel_id && (
        <Script id="tv-tiktok-pixel" strategy="afterInteractive">
          {`!function (w, d, t) {
w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];
ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";
ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;
var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;
var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
ttq.load('${tiktok_pixel_id.replace(/'/g, "")}');
ttq.page();
}(window, document, 'ttq');`}
        </Script>
      )}
    </>
  );
}
