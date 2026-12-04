"""Unpack an .ods spreadsheet to JSON {sheet name: [rows]} with only the standard library.
Usage: ods_json.py IN.ods OUT.json   (used for Defra's Wild_bird_populations_in_the_UK_and_England.ods, section SP)"""
import sys, json, zipfile, xml.etree.ElementTree as ET
T = '{urn:oasis:names:tc:opendocument:xmlns:table:1.0}'; O = '{urn:oasis:names:tc:opendocument:xmlns:office:1.0}'
root = ET.fromstring(zipfile.ZipFile(sys.argv[1]).read('content.xml'))
out = {}
for t in root.iter(T + 'table'):
    rows = []
    for r in t.iter(T + 'table-row'):
        cells = []
        for c in r:
            n = int(c.get(T + 'number-columns-repeated', '1'))
            v = c.get(O + 'value')
            if v is None: v = ''.join(c.itertext()) or None
            cells += [v] * min(n, 50)
        while cells and cells[-1] is None: cells.pop()
        if int(r.get(T + 'number-rows-repeated', '1')) < 5: rows.append(cells)   # skip the long blank tail
    out[t.get(T + 'name')] = rows
json.dump(out, open(sys.argv[2], 'w'))
