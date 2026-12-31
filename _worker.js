const SUPABASE_URL = "https://kuylhjcvodgqoykebakq.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_wWLtH6VItpPlyJXdiRV1Vw_hl6QmRmB";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function setMeta(html, attribute, name, value) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`<meta\s+[^>]*${attribute}=["']${escapedName}["'][^>]*>`, "i");
  const tag = `<meta ${attribute}="${name}" content="${escapeHtml(value)}">`;
  if (pattern.test(html)) return html.replace(pattern, tag);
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

async function articlePage(request, env) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return env.ASSETS.fetch(request);

  try {
    const [article, assetResponse] = await Promise.all([
      getPublishedArticle(id),
      env.ASSETS.fetch(new Request(new URL("/article.html", url.origin), request))
    ]);
    if (!article) return assetResponse;

    const seoTitle = String(article.seo_title || `${article.title} | OX+ NEWS`).trim();
    const seoDescription = String(article.seo_description || article.excerpt || article.content || "Read the latest news from Rwanda, Africa and around the world on OX+ NEWS.")
      .replace(/\s+/g, " ").trim().slice(0, 160);
    const canonical = new URL("/article", url.origin);
    canonical.searchParams.set("id", article.id);
    const imageUrl = article.image_url || "";
    let html = await assetResponse.text();

    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(seoTitle)}</title>`);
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
    if (/<link\s+rel=["']canonical["']/i.test(html)) {
      html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, canonicalTag);
    } else {
      html = html.replace("</head>", `  ${canonicalTag}\n</head>`);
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
    html = html.replace("</head>", `  <script type="application/ld+json">${JSON.stringify(structuredData).replace(/</g, "\\u003c")}</script>\n</head>`);

    const headers = new Headers(assetResponse.headers);
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Cache-Control", "public, max-age=60");
    return new Response(html, { status: assetResponse.status, headers });
  } catch (error) {
    console.error("Article preview rendering failed:", error);
    return env.ASSETS.fetch(request);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if ((url.pathname === "/article" || url.pathname === "/article.html") && (request.method === "GET" || request.method === "HEAD")) {
      if (request.method === "HEAD") return env.ASSETS.fetch(request);
      return articlePage(request, env);
    }
    return env.ASSETS.fetch(request);
  }
};
