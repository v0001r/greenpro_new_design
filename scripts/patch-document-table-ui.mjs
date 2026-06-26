import fs from 'fs';

const p = 'c:/Users/ADMIN/greenpro-portals/vendor/app/urn-details/[urn]/page.tsx';
let c = fs.readFileSync(p, 'utf8');

const replacements = [
  ['renderDocumentTypeBadge(String(originalName))', 'renderDocumentTypeBadge(String(originalName), docUrl)'],
  ['renderDocumentTypeBadge(file.name)', 'renderDocumentTypeBadge(file.name, file)'],
  [
    "renderDocumentTypeBadge(String(doc.documentOriginalName || doc.documentName || 'Document'))",
    "renderDocumentTypeBadge(String(doc.documentOriginalName || doc.documentName || 'Document'), docUrl)",
  ],
];

for (const [from, to] of replacements) {
  const n = (c.split(from).length - 1);
  c = c.split(from).join(to);
  console.log(`${from} -> ${n} replacements`);
}

// Delete button: existing with isDeletingDocument
const deleteExisting = `                                  <td className="px-4 py-3 text-center">
                                    <button
                                      type="button"
                                      disabled={isDeletingDocument('process_manufacturing', doc.productDocumentId)}
                                      onClick={() => handleDeleteExistingDocument(doc, 'process_manufacturing')}
                                      className="px-5 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-md font-semibold"
                                    >
                                      {isDeletingDocument('process_manufacturing', doc.productDocumentId) ? 'Deleting...' : 'Delete'}
                                    </button>
                                  </td>`;

// Generic pattern replace via regex for delete buttons in document tables
c = c.replace(
  /<td className="px-4 py-3 text-center">\s*<button\s+type="button"\s+disabled=\{isDeletingDocument\(([^)]+)\)\}\s+onClick=\{(\(\) => handleDeleteExistingDocument\(doc, [^)]+\))\}\s+className="px-5 py-2 bg-red-500[^"]*"[^>]*>\s*\{isDeletingDocument\(\1\)[^}]*\}\s*<\/button>\s*<\/td>/g,
  '<td className="px-4 py-3 text-center"><DocumentDeleteIconButton onClick={$2} disabled={isDeletingDocument($1)} loading={isDeletingDocument($1)} /></td>'
);

c = c.replace(
  /<td className="px-4 py-3 text-center">\s*<button\s+type="button"\s+onClick=\{([^}]+)\}\s+className="px-5 py-2 bg-red-500 hover:bg-red-600 text-white rounded-md font-semibold"\s*>\s*Delete\s*<\/button>\s*<\/td>/g,
  '<td className="px-4 py-3 text-center"><DocumentDeleteIconButton onClick={() => { $1 }} /></td>'
);

// Manufacturing existing delete - special case with different section key
c = c.replace(
  /<td className="px-4 py-3 text-center">\s*<button\s+type="button"\s+disabled=\{isDeletingDocument\('process_manufacturing', doc\.productDocumentId\)\}\s+onClick=\{\(\) => handleDeleteExistingDocument\(doc, 'process_manufacturing'\)\}\s+className="px-5 py-2 bg-red-500[^"]*"[^>]*>\s*\{isDeletingDocument\('process_manufacturing', doc\.productDocumentId\) \? 'Deleting\.\.\.' : 'Delete'\}\s*<\/button>\s*<\/td>/g,
  `<td className="px-4 py-3 text-center"><DocumentDeleteIconButton onClick={() => handleDeleteExistingDocument(doc, 'process_manufacturing')} disabled={isDeletingDocument('process_manufacturing', doc.productDocumentId)} loading={isDeletingDocument('process_manufacturing', doc.productDocumentId)} /></td>`
);

if (!c.includes('VendorDocumentPreviewModal')) {
  c = c.replace(
    '</MainLayout>',
    `      <VendorDocumentPreviewModal preview={documentPreview} onClose={closeDocumentPreview} />\n    </MainLayout>`
  );
  console.log('added modal');
}

fs.writeFileSync(p, c);
console.log('done');
