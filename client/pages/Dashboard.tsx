import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import DocumentUpload from "@/components/DocumentUpload";
import { FileText, LogOut, Grid, List, Trash2, Download, Search, Filter, X } from "lucide-react";
import { toast } from "sonner";

interface Document {
  id: string;
  originalName: string;
  filename: string;
  size: number;
  uploadedAt: string;
}

const FILE_TYPES = [
  { value: "pdf", label: "PDF", icon: "📄" },
  { value: "doc", label: "Word", icon: "📝" },
  { value: "docx", label: "Word (DOCX)", icon: "📝" },
  { value: "xls", label: "Excel", icon: "📊" },
  { value: "xlsx", label: "Excel (XLSX)", icon: "📊" },
  { value: "ppt", label: "PowerPoint", icon: "🎯" },
  { value: "pptx", label: "PowerPoint (PPTX)", icon: "🎯" },
  { value: "txt", label: "Text", icon: "📋" },
];

export default function Dashboard() {
  const { user, isAuthenticated, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFileTypes, setSelectedFileTypes] = useState<string[]>([]);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const limit = 25;
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/signin");
    }
  }, [isAuthenticated, loading, navigate]);

  // Fetch documents with optional search and file type filter
  const fetchDocuments = async (query: string = "", fileTypes: string[] = [], pageNum: number = 1) => {
    try {
      setIsLoadingDocs(true);
      const token = localStorage.getItem("authToken");
      if (!token) {
        return;
      }

      // Build query params
      const params = new URLSearchParams();
      if (query.trim()) {
        params.set("q", query.trim());
      }
      if (fileTypes.length > 0) {
        params.set("fileTypes", fileTypes.join(","));
      }
      params.set("page", String(pageNum));
      params.set("limit", String(limit));

      const response = await fetch(`/api/documents?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Support both new (results, total) and old (documents) response formats
        const docs = data.results || data.documents || [];
        const totalCount = data.total || docs.length;
        setDocuments(docs);
        setTotal(totalCount);
        setTotalPages(Math.ceil(totalCount / limit));
      } else {
        console.error("Failed to fetch documents");
        toast.error("Failed to load documents");
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
      toast.error("Failed to load documents");
    } finally {
      setIsLoadingDocs(false);
    }
  };

  // Debounced search handler
  useEffect(() => {
    // Clear previous debounce timer
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set new debounce timer
    debounceRef.current = setTimeout(() => {
      setPage(1); // Reset to first page on new search
      fetchDocuments(searchQuery, selectedFileTypes, 1);
    }, 300); // 300ms debounce

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchQuery, selectedFileTypes]);

  // Fetch initial documents on auth
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchDocuments("", [], 1);
    }
  }, [isAuthenticated, user]);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const handleUploadSuccess = () => {
    toast.success("Document uploaded successfully!");
    setSearchQuery("");
    setSelectedFileTypes([]);
    setPage(1);
    fetchDocuments("", [], 1);
  };

  const handleDownloadDocument = async (doc: Document) => {
    try {
      const token = localStorage.getItem("authToken");
      if (!token) {
        return;
      }

      const response = await fetch(`/api/documents/${doc.id}/download`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          try {
            const err = await response.json();
            toast.error(err?.message || "File not found on server. Try re-uploading.");
          } catch {
            toast.error("File not found on server. Try re-uploading.");
          }
        } else {
          toast.error("Failed to download document");
        }
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const disposition = response.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="?([^";]+)"?/i);
      const filename = match?.[1] || doc.originalName;

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading document:", error);
      toast.error("Failed to download document");
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      setDeletingId(docId);
      const token = localStorage.getItem("authToken");
      if (!token) {
        return;
      }

      const response = await fetch(`/api/documents/${docId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("Document deleted successfully!");
        setDocuments(documents.filter((doc) => doc.id !== docId));
        setTotal(Math.max(0, total - 1));
      } else {
        toast.error("Failed to delete document");
      }
    } catch (error) {
      console.error("Error deleting document:", error);
      toast.error("Failed to delete document");
    } finally {
      setDeletingId(null);
    }
  };

  const toggleFileType = (fileType: string) => {
    setSelectedFileTypes((prev) =>
      prev.includes(fileType) ? prev.filter((t) => t !== fileType) : [...prev, fileType]
    );
    setPage(1); // Reset to first page when filter changes
  };

  const clearFilters = () => {
    setSelectedFileTypes([]);
    setSearchQuery("");
    setPage(1);
  };

  const getFileTypeFromName = (filename: string): string => {
    const ext = filename.split(".").pop()?.toLowerCase() || "unknown";
    return ext;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const totalSize = documents.reduce((sum, doc) => sum + doc.size, 0);

  const handlePrevPage = () => {
    if (page > 1) {
      const newPage = page - 1;
      setPage(newPage);
      fetchDocuments(searchQuery, selectedFileTypes, newPage);
    }
  };

  const handleNextPage = () => {
    if (page < totalPages) {
      const newPage = page + 1;
      setPage(newPage);
      fetchDocuments(searchQuery, selectedFileTypes, newPage);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 text-indigo-600 mx-auto mb-4" />
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-2xl font-bold text-slate-900">DocHub</h1>
                <p className="text-sm text-slate-600">Welcome, {user.name}</p>
              </div>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search & Filter Bar */}
        <div className="mb-8 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search documents by name, filename, or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
            />
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowFilterMenu(!showFilterMenu)}
                className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition"
              >
                <Filter className="w-5 h-5" />
                File Type {selectedFileTypes.length > 0 && `(${selectedFileTypes.length})`}
              </button>

              {/* Filter Dropdown */}
              {showFilterMenu && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-slate-300 rounded-lg shadow-lg z-10">
                  <div className="p-3 space-y-2">
                    {FILE_TYPES.map((fileType) => (
                      <label key={fileType.value} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-2 rounded">
                        <input
                          type="checkbox"
                          checked={selectedFileTypes.includes(fileType.value)}
                          onChange={() => toggleFileType(fileType.value)}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                        />
                        <span className="text-sm text-slate-700">
                          {fileType.icon} {fileType.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Clear Filters Button */}
            {(searchQuery || selectedFileTypes.length > 0) && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                title="Clear search and filters"
              >
                <X className="w-4 h-4" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">My Documents</h2>
            <p className="text-slate-600 mt-1">{total} document{total !== 1 ? "s" : ""} found</p>
          </div>
          <div className="flex items-center gap-2">
            {documents.length > 0 && (
              <div className="flex items-center border border-slate-300 rounded-lg">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2 transition ${viewMode === "grid" ? "bg-indigo-100 text-indigo-600" : "text-slate-600 hover:bg-slate-100"}`}
                  title="Grid view"
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2 transition ${viewMode === "list" ? "bg-indigo-100 text-indigo-600" : "text-slate-600 hover:bg-slate-100"}`}
                  title="List view"
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            )}
            <DocumentUpload onUploadSuccess={handleUploadSuccess} />
          </div>
        </div>

        {/* Documents List/Grid or Empty State */}
        {isLoadingDocs ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <div className="animate-spin h-8 w-8 text-indigo-600 mx-auto mb-4" />
            <p className="text-slate-600">Searching documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12">
            <div className="text-center">
              <div className="inline-block p-4 bg-slate-100 rounded-full mb-6">
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-2xl font-semibold text-slate-900 mb-2">
                {searchQuery || selectedFileTypes.length > 0 ? "No documents found" : "No documents yet"}
              </h3>
              <p className="text-slate-600 mb-8 max-w-md mx-auto">
                {searchQuery || selectedFileTypes.length > 0
                  ? "Try adjusting your search terms or filters."
                  : "Start by uploading your first document. It will be securely stored and easily accessible from anywhere."}
              </p>
              <DocumentUpload onUploadSuccess={handleUploadSuccess} />
            </div>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.map((doc) => (
              <div key={doc.id} className="bg-white rounded-lg border border-slate-200 p-6 hover:border-indigo-300 transition">
                <div className="flex items-start justify-between mb-4">
                  <div className="inline-block p-3 bg-indigo-100 rounded-lg">
                    <FileText className="w-6 h-6 text-indigo-600" />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDownloadDocument(doc)}
                      className="text-slate-400 hover:text-indigo-600 transition"
                      title="Download document"
                    >
                      <Download className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(doc.id)}
                      disabled={deletingId === doc.id}
                      className="text-slate-400 hover:text-red-600 transition disabled:opacity-50"
                      title="Delete document"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2" title={doc.originalName}>
                  {doc.originalName}
                </h3>
                <div className="space-y-1 text-sm text-slate-600">
                  <p>Type: {getFileTypeFromName(doc.filename).toUpperCase()}</p>
                  <p>Size: {formatFileSize(doc.size)}</p>
                  <p>Uploaded: {formatDate(doc.uploadedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Name</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Type</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Size</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-900">Uploaded</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-200 hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                        <span className="text-slate-900 font-medium" title={doc.originalName}>
                          {doc.originalName.length > 40 ? doc.originalName.substring(0, 40) + "..." : doc.originalName}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{getFileTypeFromName(doc.filename).toUpperCase()}</td>
                    <td className="px-6 py-4 text-slate-600">{formatFileSize(doc.size)}</td>
                    <td className="px-6 py-4 text-slate-600">{formatDate(doc.uploadedAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleDownloadDocument(doc)}
                          className="text-slate-400 hover:text-indigo-600 transition"
                          title="Download document"
                        >
                          <Download className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={deletingId === doc.id}
                          className="text-slate-400 hover:text-red-600 transition disabled:opacity-50"
                          title="Delete document"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && documents.length > 0 && (
          <div className="flex items-center justify-center gap-4 mt-8">
            <button
              onClick={handlePrevPage}
              disabled={page <= 1}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              Previous
            </button>
            <span className="text-slate-700 font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={handleNextPage}
              disabled={page >= totalPages}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        )}

        {/* Quick Stats */}
        {documents.length > 0 && (
          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              { label: "Total Documents", value: total.toString(), color: "indigo" },
              { label: "Storage Used", value: formatFileSize(totalSize), color: "blue" },
              { label: "Shared Documents", value: "0", color: "cyan" },
            ].map((stat, index) => (
              <div key={index} className="bg-white rounded-lg p-6 border border-slate-200">
                <p className="text-slate-600 text-sm font-medium mb-2">{stat.label}</p>
                <p className={`text-3xl font-bold text-${stat.color}-600`}>{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Info Section */}
        {documents.length > 0 && (
          <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-2">Your Documents</h3>
            <p className="text-blue-800 text-sm">
              You have {total} document{total !== 1 ? "s" : ""} stored securely. Use the search box and file type filters above to find documents quickly.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
