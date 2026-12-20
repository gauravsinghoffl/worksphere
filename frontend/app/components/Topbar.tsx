
export default function Topbar() {
  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">

      <div>
        <p className="text-sm text-slate-500">
          Workspace / Overview
        </p>
        <h2 className="text-lg font-semibold text-slate-900">
          My Workspace
        </h2>
      </div>

      <div className="flex items-center gap-4">

        <input
          type="text"
          placeholder="Search anything..."
          className="w-56 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-blue-500"
        />

        <button
          aria-label="Notifications"
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
        >
          🔔
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
            GS
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-800">
              Gaurav Singh
            </p>
            <p className="text-xs text-slate-500">
              Workspace Admin
            </p>
          </div>
        </div>

      </div>
    </header>
  );
}
