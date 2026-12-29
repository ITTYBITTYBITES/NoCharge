#!/usr/bin/env python3
"""Validate generated feeds and representative canonical head metadata."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET

root = Path('dist')
def canonical(url):
    p = urlparse(url)
    return p.scheme == 'https' and p.netloc == 'nocharge.net' and not p.query and not p.fragment

for file in ['feed.xml', 'printables/rss.xml']:
    channel = ET.parse(root / file).getroot().find('channel')
    assert channel is not None and channel.findtext('title') and channel.findtext('description')
    items = channel.findall('item')
    assert items, file
    urls = [item.findtext('link') for item in items]
    assert all(canonical(url) for url in urls) and len(set(urls)) == len(urls)
    assert all(item.findtext('title') and item.findtext('description') and item.findtext('guid') == item.findtext('link') for item in items)
    if file.startswith('printables/'):
        assert all(urlparse(url).path.startswith('/printables/') for url in urls)

catalog = json.loads((root / 'feeds/catalog.json').read_text())
items = catalog['items']
assert {item['type'] for item in items} == {'arcade', 'experiences', 'tools', 'printables'}
assert len({item['url'] for item in items}) == len(items)
assert all(canonical(item['url']) and canonical(item['image']) and item['title'] and item['description'] and item['category'] for item in items)
assert all((root / urlparse(item['url']).path.lstrip('/') / 'index.html').exists() for item in items)

class Head(HTMLParser):
    def __init__(self): super().__init__(); self.meta = {}; self.robots = []; self.links = []; self.jsonld = []; self.capture = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            self.meta[a.get('property', a.get('name'))] = a.get('content')
            if a.get('name') == 'robots': self.robots.append(a.get('content') or '')
        if tag == 'link': self.links.append(a)
        if tag == 'script' and a.get('type') == 'application/ld+json': self.capture = True
    def handle_endtag(self, tag):
        if tag == 'script': self.capture = False
    def handle_data(self, data):
        if self.capture: self.jsonld.append(data)

paths = [root / 'index.html']
for pattern in ['arcade/*/index.html', 'experiences/*/index.html', 'tools/*/index.html', 'guides/*/index.html', 'printables/topics/*/index.html']:
    paths.extend(root.glob(pattern))
titles = set()
for path in paths:
    h = Head(); h.feed(path.read_text())
    # Multiple robots metas may coexist (an indexing directive plus preview
    # hints such as max-image-preview:large). Collecting them matters: a dict
    # keyed by name collapses duplicates last-wins, which silently disabled
    # this noindex skip for alias documents. Skip when ANY directive noindexes.
    if any('noindex' in directive for directive in h.robots): continue
    for key in ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card']:
        assert h.meta.get(key), (path, key)
    assert h.meta['og:title'] not in titles, (path, h.meta['og:title'])
    titles.add(h.meta['og:title'])
    assert canonical(h.meta['og:url']) and canonical(h.meta['og:image'])
    expected_path = '/' if path == root / 'index.html' else '/' + path.relative_to(root).parent.as_posix() + '/'
    assert urlparse(h.meta['og:url']).path == expected_path, path
    assert (root / urlparse(h.meta['og:image']).path.lstrip('/')).is_file(), path
    assert h.jsonld and json.loads(''.join(h.jsonld)), path
    for href in ['https://nocharge.net/feed.xml', 'https://nocharge.net/printables/rss.xml']:
        assert any(link.get('href') == href and link.get('rel') == 'alternate' and link.get('type') == 'application/rss+xml' for link in h.links), path
print(f'PASS: RSS XML, catalog, and {len(titles)} canonical metadata heads')
