import type { Metadata } from "next";
import { SessionProvider } from "next-auth/react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const metadata: Metadata = {
    title: "Admin | Insono Hearing",
    robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <div className="min-h-screen bg-gray-50 flex flex-col lg:flex-row">
                <AdminSidebar />
                <main className="flex-1 min-w-0 overflow-auto lg:ml-64">
                    {children}
                </main>
            </div>
        </SessionProvider>
    );
}
