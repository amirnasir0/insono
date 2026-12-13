"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

interface Status {
    pixelId: string;
    configured: boolean;
    source: "admin" | "env" | null;
    last4: string | null;
}

const API = "/api/admin/lf/meta";

export default function MetaCapiCard() {
    const [status, setStatus] = useState<Status | null>(null);
    const [token, setToken] = useState("");
    const [testCode, setTestCode] = useState("");
    const [busy, setBusy] = useState<"save" | "remove" | "test" | null>(null);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    useEffect(() => {
        fetch(API)
            .then(async (r) => {
                if (!r.ok) throw new Error();
                setStatus(await r.json());
            })
            .catch(() => setMessage({ ok: false, text: "Could not load the Meta settings." }));
    }, []);

    async function call(kind: "save" | "remove" | "test", method: string, body?: object) {
        setBusy(kind);
        setMessage(null);
        try {
            const res = await fetch(API, {
                method,
                headers: { "Content-Type": "application/json" },
                ...(body ? { body: JSON.stringify(body) } : {}),
            });
            const d = await res.json();
            if (!res.ok) throw new Error(d.error || "Something went wrong.");
            if (kind === "test") {
                setMessage({ ok: true, text: "Test sent. It should appear in Events Manager → Test events." });
            } else {
                setStatus(d);
                setToken("");
                setMessage({ ok: true, text: kind === "save" ? "Token saved. New leads will use it." : "Token removed." });
            }
        } catch (e) {
            setMessage({ ok: false, text: (e as Error).message });
        } finally {
            setBusy(null);
        }
    }

    const input = "flex-1 min-w-[220px] px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#023784]/30 focus:border-[#023784]";

    return (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-semibold text-gray-800">Meta Conversions API</h2>
                {status && (
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${status.configured ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>
                        {status.configured ? `Token added (ends in ${status.last4})` : "No token yet"}
                    </span>
                )}
            </div>
            <p className="text-sm text-gray-500 mt-1">
                Sends each completed lead to Meta from our server too, so leads the browser pixel misses are still counted.
                {status && <> Pixel {status.pixelId}.</>}
                {status?.source === "env" && <> The current token comes from the server environment; one saved here replaces it.</>}
            </p>

            <form
                className="mt-5"
                onSubmit={(e) => { e.preventDefault(); call("save", "PUT", { token }); }}
            >
                <label htmlFor="meta-token" className="block text-sm font-medium text-gray-700 mb-1.5">
                    {status?.configured ? "Replace access token" : "Access token"}
                </label>
                <div className="flex flex-wrap gap-3">
                    <input
                        id="meta-token"
                        type="password"
                        autoComplete="new-password"
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="Paste the token"
                        className={input}
                    />
                    <button
                        type="submit"
                        disabled={!!busy || !token.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#023784] text-white text-sm font-medium hover:bg-[#012d66] disabled:opacity-50"
                    >
                        {busy === "save" && <Loader2 size={15} className="animate-spin" />} Save token
                    </button>
                    {status?.source === "admin" && (
                        <button
                            type="button"
                            disabled={!!busy}
                            onClick={() => { if (confirm("Remove the saved Meta token?")) call("remove", "DELETE"); }}
                            className="px-3 py-2.5 text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                            Remove
                        </button>
                    )}
                </div>
                <p className="text-xs text-gray-500 mt-1.5">
                    Meta Events Manager → your pixel → Settings → Conversions API → Generate access token. The full token is never shown again here.
                </p>
            </form>

            {status?.configured && (
                <form
                    className="mt-5 pt-5 border-t border-gray-100"
                    onSubmit={(e) => { e.preventDefault(); call("test", "POST", { testCode }); }}
                >
                    <label htmlFor="meta-test" className="block text-sm font-medium text-gray-700 mb-1.5">Send a test event</label>
                    <div className="flex flex-wrap gap-3">
                        <input id="meta-test" value={testCode} onChange={(e) => setTestCode(e.target.value)} placeholder="TEST12345" className={input} />
                        <button
                            type="submit"
                            disabled={!!busy || !testCode.trim()}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#023784] text-[#023784] text-sm font-medium hover:bg-blue-50 disabled:opacity-50"
                        >
                            {busy === "test" ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send test
                        </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1.5">The code is in Events Manager → Test events. It is used for this test only.</p>
                </form>
            )}

            {message && (
                <div role="status" className={`mt-4 rounded-xl p-3 text-sm flex items-center gap-2 ${message.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                    {message.ok && <CheckCircle2 size={16} />} {message.text}
                </div>
            )}
        </section>
    );
}
