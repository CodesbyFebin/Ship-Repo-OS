import { parse } from "parse5";

export function auditHtml(source) {
  if (!source.trim()) throw new Error("Paste HTML to inspect.");
  const page = parse(source);
  const tags = new Map();
  const stack = [page];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.tagName) {
      if (!tags.has(node.tagName)) tags.set(node.tagName, []);
      tags.get(node.tagName).push(node);
    }
    const children = node.childNodes ?? [];
    for (let index = children.length - 1; index >= 0; index--) stack.push(children[index]);
  }
  const elements = tag => tags.get(tag) ?? [];
  const attribute = (node, name) => node?.attrs.find(attr => attr.name === name)?.value;
  const text = node => (node?.childNodes ?? []).map(child => child.value ?? "").join("").trim();
  const metadata = name => attribute(elements("meta").find(meta =>
    (attribute(meta, "name") || attribute(meta, "property"))?.toLowerCase() === name), "content")?.trim();
  const title = text(elements("title")[0]);
  const description = metadata("description");
  const canonical = attribute(elements("link").find(link =>
    attribute(link, "rel")?.toLowerCase().split(/\s+/).includes("canonical")), "href")?.trim();
  const h1 = elements("h1").length;
  const images = elements("img");
  const missingAlt = images.filter(image => attribute(image, "alt") === undefined).length;
  const jsonLd = elements("script").filter(script =>
    attribute(script, "type")?.toLowerCase() === "application/ld+json");
  const badJson = jsonLd.filter(node => { try { JSON.parse(text(node)); return false; } catch { return true; } });
  const robots = metadata("robots");
  const social = ["og:title", "og:description", "og:image"].filter(name => !metadata(name));
  const absoluteCanonical = canonical ? /^https?:\/\/[^/\s]+/i.test(canonical) : false;
  return [
    ["Title", Boolean(title), title || "Add a descriptive page title."],
    ["Meta description", Boolean(description), description || "Describe this page in one or two sentences."],
    ["Canonical URL", absoluteCanonical, canonical || "Add an absolute canonical URL."],
    ["Primary heading", h1 === 1, `${h1} H1 elements found.`],
    ["Image alt attributes", missingAlt === 0, `${missingAlt} of ${images.length} images lack an alt attribute.`],
    ["Robots directive", !/\b(?:noindex|none)\b/i.test(robots || ""), robots || "No meta robots directive found."],
    ["Social previews", social.length === 0, social.length ? `Missing ${social.join(", ")}.` : "Title, description and image are present."],
    ["Structured data", Boolean(jsonLd.length) && badJson.length === 0, `${jsonLd.length} JSON-LD blocks, ${badJson.length} with syntax errors.`],
  ];
}
