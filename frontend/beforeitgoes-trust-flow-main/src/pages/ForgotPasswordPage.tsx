import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import { toast } from "sonner";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 1200);
  };

  return (
    <AuthSplitLayout
      title={sent ? "Check your inbox" : "Forgot your password?"}
      subtitle={sent ? undefined : "No worries — we'll send you a reset link"}
      brandHeading="Don't worry,\nwe've got you."
      brandSubtext="Password resets are quick and secure. You'll be back in no time."
    >
      <div className="auth-card">
        <AnimatePresence mode="wait">
          {!sent ? (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="mb-6">
                <label className="auth-label">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                  <input
                    type="email"
                    className="auth-input pl-11"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={loading || !email}
                className="btn-primary mb-4"
              >
                {loading ? "Sending…" : "Send Reset Link"}
              </button>

              <Link
                to="/signin"
                className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center bg-accent">
                <CheckCircle2 className="w-7 h-7 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                We sent a password reset link to
              </p>
              <p className="text-sm font-semibold text-foreground mb-6">{email}</p>
              <p className="text-xs text-muted-foreground mb-6">
                Didn't get the email? Check your spam folder or{" "}
                <button
                  onClick={() => setSent(false)}
                  className="text-primary hover:text-primary/80 font-medium transition-colors duration-200"
                >
                  try again
                </button>
              </p>
              <Link to="/signin" className="btn-secondary inline-block text-center">
                Back to sign in
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AuthSplitLayout>
  );
};

export default ForgotPasswordPage;
