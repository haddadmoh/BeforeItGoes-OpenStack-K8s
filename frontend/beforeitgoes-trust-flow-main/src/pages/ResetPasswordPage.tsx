import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Lock, CheckCircle2, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { toast } from "sonner";

type PageState = "form" | "success" | "invalid";

const ResetPasswordPage = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageState, setPageState] = useState<PageState>("form");

  const passwordStrength = (() => {
    if (password.length === 0) return null;
    if (password.length < 8) return { label: "Too short", color: "bg-destructive" };
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    const score = [hasUpper, hasNumber, hasSpecial].filter(Boolean).length;
    if (score <= 1) return { label: "Weak", color: "bg-warning" };
    if (score === 2) return { label: "Good", color: "bg-primary" };
    return { label: "Strong", color: "bg-success" };
  })();

  const handleReset = () => {
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setPageState("success");
    }, 1200);
  };

  return (
    <AuthSplitLayout
      title={
        pageState === "success"
          ? "Password updated"
          : pageState === "invalid"
          ? "Invalid link"
          : "Set a new password"
      }
      subtitle={pageState === "form" ? "Choose a strong password for your account" : undefined}
      brandHeading="Almost there.\nSecure your account."
      brandSubtext="A strong password keeps your account safe. Choose something memorable but hard to guess."
    >
      <div className="auth-card">
        <AnimatePresence mode="wait">
          {pageState === "form" && (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="mb-5">
                <label className="auth-label">New password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                  <input
                    type={showPassword ? "text" : "password"}
                    className="auth-input pl-11 pr-11"
                    placeholder="Min 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors duration-200"
                  >
                    {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
                {passwordStrength && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color}`}
                        style={{
                          width:
                            passwordStrength.label === "Too short"
                              ? "20%"
                              : passwordStrength.label === "Weak"
                              ? "45%"
                              : passwordStrength.label === "Good"
                              ? "70%"
                              : "100%",
                        }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{passwordStrength.label}</span>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <label className="auth-label">Confirm new password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                  <input
                    type="password"
                    className="auth-input pl-11"
                    placeholder="Re-enter password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
                {confirm && confirm !== password && (
                  <p className="text-xs text-destructive mt-1.5">Passwords do not match</p>
                )}
              </div>

              <button
                onClick={handleReset}
                disabled={loading || !password || !confirm}
                className="btn-primary"
              >
                {loading ? "Updating…" : "Update Password"}
              </button>
            </motion.div>
          )}

          {pageState === "success" && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center bg-accent">
                <CheckCircle2 className="w-7 h-7 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Your password has been updated successfully. You can now sign in with your new password.
              </p>
              <Link to="/signin" className="btn-primary inline-block text-center">
                Go to Sign In
              </Link>
            </motion.div>
          )}

          {pageState === "invalid" && (
            <motion.div
              key="invalid"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center bg-destructive/10">
                <AlertTriangle className="w-7 h-7 text-destructive" />
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                This reset link is invalid or has expired. Please request a new one.
              </p>
              <Link to="/forgot-password" className="btn-primary inline-block text-center">
                Request New Link
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthSplitLayout>
  );
};

export default ResetPasswordPage;
