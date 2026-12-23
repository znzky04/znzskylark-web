// Public articles are data. Never insert HTML, tag names or attribute maps supplied by a post.
(() => {
  'use strict';
  const el = tag => document.createElement(tag);
  const text = value => document.createTextNode(typeof value === 'string' ? value : '');
  const blocks = new Map(Object.entries({
    paragraph:'p', bulletList:'ul', orderedList:'ol', listItem:'li',
    blockquote:'blockquote', horizontalRule:'hr', hardBreak:'br', codeBlock:'pre'
  }));
  const marks = new Map(Object.entries({
    bold:'strong', italic:'em', underline:'u', code:'code', strike:'s'
  }));

  function link(href, child) {
    if (typeof href !== 'string' || href.length > 2048 || !/^https?:\/\//i.test(href) || /[\x00-\x20\\]/.test(href)) return child;
    let url;
    try { url = new URL(href); } catch { return child; }
    if (url.username || url.password) return child;
    const a = el('a');
    a.href = url.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer nofollow ugc';
    a.append(child);
    return a;
  }

  function picture({src, alt, title}) {
    // Match the public service's inline image types. No trackers, local files or SVG.
    if (typeof src !== 'string' || src.length > 8 * 1024 * 1024 ||
        !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(src)) return text(alt);
    const img = el('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = typeof alt === 'string' ? alt : '';
    if (typeof title === 'string') img.title = title;
    img.src = src;
    return img;
  }

  function richDocument(doc) {
    // Keep the same bounds as the old public-post service.
    let remaining = 6000;
    function render(node, depth) {
      if (!node || depth > 32 || --remaining < 0) return text('');
      const attrs = node.attrs || {};
      if (node.type === 'image') return picture(attrs);
      if (node.type === 'text') {
        let child = text(node.text);
        for (const mark of Array.isArray(node.marks) ? node.marks.slice(0,8) : []) {
          if (mark?.type === 'link') child = link(mark.attrs?.href, child);
          else if (marks.has(mark?.type)) {
            const wrapper = el(marks.get(mark.type));
            wrapper.append(child);
            child = wrapper;
          }
        }
        return child;
      }
      const tag = blocks.get(node.type);
      let block;
      if (node.type === 'doc') block = document.createDocumentFragment();
      else if (node.type === 'heading') {
        const level = attrs.level;
        block = el('h' + (Number.isInteger(level) && level >= 1 && level <= 6 ? level : 2));
      } else if (tag) block = el(tag);
      else return text(node.text);
      if (tag === 'ol' && Number.isInteger(attrs.start) && attrs.start > 0 && attrs.start <= 100000) block.start = attrs.start;
      const container = tag === 'pre' ? block.appendChild(el('code')) : block;
      if (Array.isArray(node.content)) {
        for (const child of node.content) {
          if (remaining <= 0) break;
          container.append(render(child, depth + 1));
        }
      }
      if (tag === 'p' && !block.hasChildNodes()) block.append(el('br'));
      return block;
    }
    return render(doc, 0);
  }

  // The bundled Markdown entries use paragraphs and inline code. Also handle
  // simple headings, emphasis and web links, leaving unsupported markup as text.
  function markdown(source) {
    const result = document.createDocumentFragment();
    for (const paragraph of source.replace(/\r\n?/g, '\n').trim().split(/\n(?:[ \t]*\n)+/)) {
      if (!paragraph) continue;
      const heading = /^(#{1,6})[ \t]+/.exec(paragraph);
      const line = heading ? paragraph.slice(heading[0].length) : paragraph;
      const block = el(heading ? 'h' + heading[1].length : 'p');
      const tokens = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\[\]\n]+)\]\(([^()\s]+)\)/g;
      let offset = 0;
      for (const match of line.matchAll(tokens)) {
        block.append(line.slice(offset, match.index));
        if (match[4]) block.append(link(match[5], text(match[4])));
        else {
          const span = el(match[1] ? 'code' : match[2] ? 'strong' : 'em');
          span.textContent = match[1] || match[2] || match[3];
          block.append(span);
        }
        offset = match.index + match[0].length;
      }
      block.append(line.slice(offset));
      result.append(block);
    }
    return result;
  }

  window.renderNote = post => {
    const content = post?.content ?? post?.body;
    if (typeof content === 'string') return markdown(content);
    if (content?.type === 'doc') return richDocument(content);
    return markdown(typeof post?.plainText === 'string' ? post.plainText : '');
  };
})();
