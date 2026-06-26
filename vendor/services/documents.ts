/**
 * Read-only document version/history APIs (add-on; live upload/delete unchanged).
 */
export {
  getDocumentHistory,
  getLatestDocumentMetadata,
  type DocumentHistoryData,
  type DocumentStreamMetadata,
  type DocumentVersionAction,
  type DocumentVersionEntry,
} from './documentHistory.service';
