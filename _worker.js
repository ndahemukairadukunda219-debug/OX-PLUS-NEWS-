const SUPABASE_URL = "https://kuylhjcvodgqoykebakq.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_wWLtH6VItpPlyJXdiRV1Vw_hl6QmRmB";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function setMeta(html, attribute, name, value) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`<meta\\s+[^>]*\\b${attribute}\\s*=\\s*["']${escapedName}["'][^>]*>`, "gi");
  const tag = `<meta ${attribute}="${name}" content="${escapeHtml(value)}">`;
  const updated = html.replace(pattern, tag);
  if (updated !== html) return updated;
  return html.replace("</head>", `  ${tag}\n</head>`);
}

async function getPublishedArticle(id) {
  const query = new URLSearchParams({
    select: "id,title,excerpt,content,category,image_url,author_name,published_at,seo_title,seo_description,seo_keywords",
    id: `eq.${id}`,
    status: "eq.published",
    limit: "1"
  });
  const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?${query}`, {
    headers: {
      apikey: SUPABASE_PUBLIC_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`,
      Accept: "application/json"
    }
  });
  if (!response.ok) throw new Error(`Supabase returned ${response.status}`);
  const rows = await response.json();
  return rows[0] || null;
}

function articleIdFromUrl(url) {
  const parts = url.pathname.split("/").filter(Boolean);
  const pathId = parts.length === 2 && parts[0] === "article" && parts[1].length > 0 && [...parts[1]].every(char => char >= "0" && char <= "9") ? parts[1] : null;
  return url.searchParams.get("id") || pathId || null;
}

async function articlePage(request, env) {
  const url = new URL(request.url);
  const id = articleIdFromUrl(url);
  if (!id) return env.ASSETS.fetch(request);

  const assetResponse = await env.ASSETS.fetch(new Request(new URL("/article.html", url.origin), {
    method: "GET",
    headers: request.headers
  }));
  const headers = new Headers(assetResponse.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  const originalHtml = await assetResponse.text();
  const injectId = html => html.replace("</head>", `  <script>window.OX_NEWS_ARTICLE_ID=${JSON.stringify(String(id))};</script>\\n</head>`);

  try {
    const article = await getPublishedArticle(id);
    if (!article) return new Response(injectId(originalHtml), { status: assetResponse.status, headers });

    const seoTitle = String(article.seo_title || `${article.title} | OX+ NEWS`).trim();
    const seoDescription = String(article.seo_description || article.excerpt || article.content || "Read the latest news from Rwanda, Africa and around the world on OX+ NEWS")
      .replace(/\\s+/g, " ").trim().slice(0, 160);
    const canonical = new URL(`/article/${encodeURIComponent(article.id)}`, url.origin);
    const imageUrl = article.image_url || "";
    let html = injectId(originalHtml);

    html = html.replace(/<title>[^<]*<\\/title>/i, `<title>${escapeHtml(seoTitle)}</title>`);
    html = setMeta(html, "name", "description", seoDescription);
    html = setMeta(html, "name", "robots", "index,follow,max-image-preview:large");
    html = setMeta(html, "property", "og:type", "article");
    html = setMeta(html, "property", "og:site_name", "OX+ NEWS");
    html = setMeta(html, "property", "og:title", seoTitle);
    html = setMeta(html, "property", "og:description", seoDescription);
    html = setMeta(html, "property", "og:url", canonical.href);
    html = setMeta(html, "property", "og:image", imageUrl);
    html = setMeta(html, "property", "og:image:alt", article.title || seoTitle);
    html = setMeta(html, "name", "twitter:card", "summary_large_image");
    html = setMeta(html, "name", "twitter:title", seoTitle);
    html = setMeta(html, "name", "twitter:description", seoDescription);
    html = setMeta(html, "name", "twitter:image", imageUrl);

    const canonicalTag = `<link rel="canonical" href="${escapeHtml(canonical.href)}">`;
    if (/<link\\s+rel=["']canonical["']/i.test(html)) {
      html = html.replace(/<link\\s+rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else {
      html = html.replace("</head>", `  ${canonicalTag}\\n</head>`);
    }

    const structuredData = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: seoTitle,
      description: seoDescription,
      image: imageUrl ? [imageUrl] : undefined,
      datePublished: article.published_at || undefined,
      author: { "@type": "Person", name: article.author_name || "OX+ NEWS" },
      publisher: { "@type": "Organization", name: "OX+ NEWS" },
      mainEntityOfPage: canonical.href
    };
    html = html.replace("</head>", `  <script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, "\\\\u003c")}</script>\\n</head>`);

    return new Response(html, { status: assetResponse.status, headers });
  } catch (error) {
    console.error("Article rendering failed:", error);
    return new Response(injectId(originalHtml), { status: assetResponse.status, headers });
  }
}

function xmlEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  })[char]);
}

async function sitemapResponse(request, env) {
  const origin = new URL(request.url).origin;
  try {
    const query = new URLSearchParams({
      select: "id,published_at",
      status: "eq.published",
      order: "published_at.desc",
      limit: "1000"
    });
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?${query}`, {
      headers: {
        apikey: SUPABASE_PUBLIC_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`,
        Accept: "application/json"
      }
    });
    if (!response.ok) throw new Error(`Supabase returned ${response.status}`);
    const articles = await response.json();
    const urls = [
      { loc: `${origin}/`, priority: "1.0" },
      { loc: `${origin}/about.html`, priority: "0.5" },
      { loc: `${origin}/contact.html`, priority: "0.5" },
      ...(Array.isArray(articles) ? articles : []).map(article => ({
        loc: `${origin}/article/${encodeURIComponent(article.id)}`,
        lastmod: article.published_at ? new Date(article.published_at).toISOString().slice(0, 10) : "",
        priority: "0.8"
      }))
    ];
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(item => `  <url><loc>${xmlEscape(item.loc)}</loc>${item.lastmod ? `<lastmod>${item.lastmod}</lastmod>` : ""}<changefreq>daily</changefreq><priority>${item.priority}</priority></url>`).join("\n")}\n</urlset>`;
    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300"
      }
    });
  } catch (error) {
    console.error("Dynamic sitemap generation failed; serving static sitemap:", error);
    return env.ASSETS.fetch(new Request(new URL("/sitemap.xml", origin), request));
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/sitemap.xml" && (request.method === "GET" || request.method === "HEAD")) {
      if (request.method === "HEAD") {
        const response = await sitemapResponse(request, env);
        return new Response(null, { status: response.status, headers: response.headers });
      }
      return sitemapResponse(request, env);
    }
    if ((url.pathname === "/article" || url.pathname === "/article.html" || url.pathname.startsWith("/article/")) && (request.method === "GET" || request.method === "HEAD")) {
      if (request.method === "HEAD") return env.ASSETS.fetch(request);
      return articlePage(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
