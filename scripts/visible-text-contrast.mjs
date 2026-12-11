// Shared unchanged WCAG contrast probe used by full-site and Experience checks.
export function visibleTextContrast() {
            const parseColor = (input) => {
              if (!input) return null;
              const text = input.trim().toLowerCase();
              if (text === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
              let match = text.match(/^#([0-9a-f]{3,8})$/i);
              if (match) {
                let hex = match[1];
                if (hex.length === 3 || hex.length === 4) hex = [...hex].map((part) => part + part).join('');
                if (hex.length === 6 || hex.length === 8) {
                  return {
                    r: parseInt(hex.slice(0, 2), 16),
                    g: parseInt(hex.slice(2, 4), 16),
                    b: parseInt(hex.slice(4, 6), 16),
                    a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
                  };
                }
              }
              match = text.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
              if (match) {
                const alphaText = match[4] ?? '1';
                return {
                  r: Number(match[1]), g: Number(match[2]), b: Number(match[3]),
                  a: alphaText.endsWith('%') ? Number(alphaText.slice(0, -1)) / 100 : Number(alphaText),
                };
              }
              return null;
            };
            const composite = (top, under) => {
              const alpha = Math.max(0, Math.min(1, top.a));
              const outAlpha = alpha + under.a * (1 - alpha);
              if (outAlpha === 0) return { r: 0, g: 0, b: 0, a: 0 };
              return {
                r: (top.r * alpha + under.r * under.a * (1 - alpha)) / outAlpha,
                g: (top.g * alpha + under.g * under.a * (1 - alpha)) / outAlpha,
                b: (top.b * alpha + under.b * under.a * (1 - alpha)) / outAlpha,
                a: outAlpha,
              };
            };
            const linearChannel = (channel) => {
              const value = channel / 255;
              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            };
            const luminance = (color) => 0.2126 * linearChannel(color.r) + 0.7152 * linearChannel(color.g) + 0.0722 * linearChannel(color.b);
            const ratio = (first, second) => {
              const a = luminance(first);
              const b = luminance(second);
              return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            };
            const gradientColorCandidates = (image) => {
              if (!image || image === 'none' || !/gradient\(/i.test(image)) return [];
              const matches = image.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi) ?? [];
              return matches.map(parseColor).filter(Boolean);
            };
            const backgroundCandidates = (element) => {
              const chain = [];
              for (let current = element; current; current = current.parentElement) chain.push(current);
              chain.reverse();
              let candidates = [{ r: 255, g: 255, b: 255, a: 1 }];
              for (const current of chain) {
                const style = getComputedStyle(current);
                const ownColor = parseColor(style.backgroundColor);
                const gradients = gradientColorCandidates(style.backgroundImage);
                if (gradients.length) {
                  const under = ownColor && ownColor.a > 0
                    ? candidates.map((candidate) => composite(ownColor, candidate))
                    : candidates;
                  candidates = gradients.flatMap((color) => under.map((candidate) => composite(color, candidate)));
                } else if (ownColor && ownColor.a > 0) {
                  candidates = candidates.map((candidate) => composite(ownColor, candidate));
                }
                if (candidates.length > 64) candidates = candidates.slice(0, 64);
              }
              return candidates;
            };
            const isClippedForAssistiveText = (element) => {
              for (let current = element; current; current = current.parentElement) {
                const style = getComputedStyle(current);
                if (style.clip === 'rect(0px, 0px, 0px, 0px)' || /inset\(50%\)/.test(style.clipPath)) return true;
              }
              return false;
            };
            const failures = [];
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              if (!/[\p{L}\p{N}]/u.test(node.nodeValue ?? '')) continue;
              const element = node.parentElement;
              if (!element || isClippedForAssistiveText(element)) continue;
              let hidden = false;
              let opacity = 1;
              for (let current = element; current; current = current.parentElement) {
                const style = getComputedStyle(current);
                if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || Number(style.opacity) === 0 || current.getAttribute('aria-hidden') === 'true') {
                  hidden = true;
                  break;
                }
                opacity *= Number(style.opacity || '1');
              }
              if (hidden || opacity < 0.01) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              if (![...range.getClientRects()].some((rect) => rect.width > 0 && rect.height > 0)) continue;
              const style = getComputedStyle(element);
              const foreground = parseColor(element.namespaceURI === 'http://www.w3.org/2000/svg' ? style.fill : style.color) ?? parseColor(style.color);
              if (!foreground || foreground.a === 0) continue;
              const effectiveForeground = { ...foreground, a: foreground.a * opacity };
              const candidates = backgroundCandidates(element);
              const minimum = Math.min(...candidates.map((background) => ratio(composite(effectiveForeground, background), background)));
              if (minimum < 4.5) {
                failures.push({
                  text: (node.nodeValue ?? '').trim().replace(/\s+/g, ' ').slice(0, 90),
                  ratio: Number(minimum.toFixed(2)),
                  foreground: style.color,
                  background: candidates.map((color) => `rgb(${Math.round(color.r)},${Math.round(color.g)},${Math.round(color.b)})`),
                  tag: element.tagName.toLowerCase(),
                  className: typeof element.className === 'string' ? element.className : '',
                });
              }
            }
            return failures;
}
