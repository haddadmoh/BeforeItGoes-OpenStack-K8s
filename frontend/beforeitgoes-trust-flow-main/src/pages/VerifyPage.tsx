import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, RefreshCw } from "lucide-react";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import OTPInput from "@/components/auth/OTPInput";
import { toast } from "sonner";

const EXPIRY_SECONDS = 600;
const RESEND_COOLDOWN = 30;
const MAX_ATTEMPTS = 5;

const VerifyPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = (location.state as any)?.email || "your@email.com";

  const [code, setCode] = useState("");
  const [verified, setVerified] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [timeLeft, setTimeLeft] = useState(EXPIRY_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (timeLeft <= 0 || verified) return;
    const t = setTimeout(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, verified]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const handleVerify = useCallback(() => {
    if (code.length !== 6) return;
    if (attempts >= MAX_ATTEMPTS) {
      toast.error("Too many attempts. Please request a new code.");
      return;
    }
    if (timeLeft <= 0) {
      toast.error("Code has expired. Please request a new one.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (code === "123456") {
        setVerified(true);
        toast.success("Email verified successfully!");
      } else {
        setAttempts((p) => p + 1);
        setCode("");
        toast.error(`Invalid code. ${MAX_ATTEMPTS - attempts - 1} attempts remaining.`);
      }
    }, 1000);
  }, [code, attempts, timeLeft]);

  const handleResend = () => {
    setResendCooldown(RESEND_COOLDOWN);
    setTimeLeft(EXPIRY_SECONDS);
    setAttempts(0);
    setCode("");
    toast.success("A new code has been sent to your email.");
  };

  if (verified) {
    return (
      <AuthSplitLayout
        title="You're verified!"
        subtitle="Your account is now active"
        brandHeading="Welcome to\nBeforeItGoes!"
        brandSubtext="Your account is verified and ready to go. Start exploring the marketplace."
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="auth-card text-center"
        >
          <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center bg-accent">
            <CheckCircle2 className="w-8 h-8 text-primary" />
          </div>
          <p className="text-muted-foreground text-sm mb-6">
            Welcome aboard! You can now sign in and start using BeforeItGoes.
          </p>
          <Link to="/signin" className="btn-primary inline-block text-center">
            Go to Sign In
          </Link>
        </motion.div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout
      title="Verify your email"
      subtitle={`We sent a 6-digit code to ${email}`}
      brandHeading="One last step.\nVerify your email."
      brandSubtext="Enter the 6-digit code we sent to your inbox. It expires in 10 minutes."
    >
      <div className="auth-card">
        <div className="mb-6">
          <OTPInput value={code} onChange={setCode} disabled={loading} />
        </div>

        <div className="text-center mb-4">
          {timeLeft > 0 ? (
            <span className="text-xs text-muted-foreground">
              Code expires in{" "}
              <span className="font-semibold text-foreground">{formatTime(timeLeft)}</span>
            </span>
          ) : (
            <span className="text-xs text-destructive font-medium">
              Code expired — please resend
            </span>
          )}
        </div>

        <button
          onClick={handleVerify}
          disabled={code.length !== 6 || loading || timeLeft <= 0}
          className="btn-primary mb-3"
        >
          {loading ? "Verifying…" : "Verify Email"}
        </button>

        <button
          onClick={handleResend}
          disabled={resendCooldown > 0}
          className="btn-secondary flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
        </button>

        {attempts > 0 && attempts < MAX_ATTEMPTS && (
          <p className="text-xs text-center text-muted-foreground mt-3">
            {MAX_ATTEMPTS - attempts} attempt{MAX_ATTEMPTS - attempts !== 1 ? "s" : ""} remaining
          </p>
        )}
      </div>
    </AuthSplitLayout>
  );
};

export default VerifyPage;
