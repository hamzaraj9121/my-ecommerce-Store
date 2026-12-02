import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import {
    createAuthDiagnosticContext,
    getSession,
    logAuthDiagnostic,
} from "@/lib/auth/session";

export default async function AdminLoginPage() {
    const authContext = createAuthDiagnosticContext("app/admin/login/page");
    const session = await getSession(undefined, authContext);
    if (session?.user.role === "admin") {
        logAuthDiagnostic(
            authContext,
            "admin login page redirect",
            "/admin/dashboard (admin session)"
        );
        redirect("/admin/dashboard");
    }

    logAuthDiagnostic(
        authContext,
        "admin login page stayed on sign-in",
        session ? `role=${session.user.role}` : "no valid session"
    );
    return <AdminLoginForm />;
}
