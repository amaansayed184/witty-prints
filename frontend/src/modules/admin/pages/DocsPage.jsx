import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen, AlertCircle, Loader2 } from 'lucide-react';
import { adminAPI } from '../../../services/api';
import MermaidBlock from '../components/MermaidBlock';

export default function DocsPage() {
  const [docs, setDocs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [content, setContent] = useState('');
  const [listLoading, setListLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    adminAPI.listDocs()
      .then((res) => {
        const list = res.docs || [];
        setDocs(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch((err) => setError(err.message || 'Failed to load document list'))
      .finally(() => setListLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setContentLoading(true);
    setError(null);
    adminAPI.getDoc(selectedId)
      // Strip the leading YAML frontmatter block (---\ntitle: ...\n---) —
      // it's metadata for the doc list, not part of the rendered body, and
      // ReactMarkdown has no frontmatter plugin loaded to hide it.
      .then((res) => setContent((res.content || '').replace(/^---\n[\s\S]*?\n---\n/, '')))
      .catch((err) => setError(err.message || 'Failed to load document'))
      .finally(() => setContentLoading(false));
  }, [selectedId]);

  return (
    <div className="flex h-[calc(100vh-4rem)] -m-6">
      {/* Document list */}
      <aside className="w-72 shrink-0 border-r border-gray-200 bg-white overflow-y-auto">
        <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Documentation</h2>
        </div>
        {listLoading ? (
          <div className="p-6 flex justify-center">
            <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
          </div>
        ) : (
          <nav className="py-2">
            {docs.map((doc) => (
              <button
                key={doc.id}
                onClick={() => setSelectedId(doc.id)}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                  selectedId === doc.id
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border-r-2 border-indigo-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {doc.title}
              </button>
            ))}
          </nav>
        )}
      </aside>

      {/* Document content */}
      <main className="flex-1 overflow-y-auto bg-white">
        {error && (
          <div className="m-6 flex items-start gap-3 bg-red-50 text-red-700 border border-red-100 px-5 py-4 rounded-lg">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm">{error}</p>
          </div>
        )}
        {contentLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
          </div>
        ) : (
          !error && (
            <article className="prose prose-sm sm:prose-base max-w-4xl mx-auto px-8 py-10 prose-headings:font-bold prose-h1:text-2xl prose-h2:text-xl prose-h2:mt-10 prose-h2:border-b prose-h2:border-gray-100 prose-h2:pb-2 prose-table:text-sm prose-th:bg-gray-50 prose-a:text-indigo-600">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ inline, className, children, ...props }) {
                    const lang = /language-(\w+)/.exec(className || '');
                    if (!inline && lang && lang[1] === 'mermaid') {
                      return <MermaidBlock code={String(children).replace(/\n$/, '')} />;
                    }
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                }}
              >
                {content}
              </ReactMarkdown>
            </article>
          )
        )}
      </main>
    </div>
  );
}
