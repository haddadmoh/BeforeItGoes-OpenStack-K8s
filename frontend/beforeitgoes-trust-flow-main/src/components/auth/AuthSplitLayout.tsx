import { motion } from "framer-motion";
import { Leaf } from "lucide-react";
import { Link } from "react-router-dom";

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  brandHeading?: string;
  brandSubtext?: string;
}

const AuthSplitLayout = ({
  children,
  title,
  subtitle,
  maxWidth = "420px",
  brandHeading = "Reduce waste.\nSave money.\nMake an impact.",
  brandSubtext = "Join thousands of businesses and individuals building a more sustainable future with BeforeItGoes.",
}: AuthSplitLayoutProps) => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "var(--gradient-brand)" }}
            >
              <Leaf className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">BeforeItGoes</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link
              to="/signin"
              className="text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="btn-primary !w-auto !py-2 !px-5 inline-block text-center no-underline"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="flex-1 flex">
        {/* Left branding panel */}
        <div
          className="hidden lg:flex lg:w-[45%] xl:w-1/2 relative overflow-hidden items-center justify-center"
          style={{
            background:
              "linear-gradient(135deg, hsl(152 45% 42% / 0.06), hsl(165 50% 48% / 0.12), hsl(152 45% 42% / 0.04))",
          }}
        >
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: "radial-gradient(hsl(152 45% 42%) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative z-10 max-w-md px-12"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-8"
              style={{ background: "var(--gradient-brand)" }}
            >
              <Leaf className="w-7 h-7 text-primary-foreground" />
            </div>
            <h2 className="text-3xl font-bold text-foreground mb-4 leading-tight whitespace-pre-line">
              {brandHeading}
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">{brandSubtext}</p>
            <div className="mt-10 flex items-center gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-9 h-9 rounded-full bg-muted border-2 border-card -ml-2 first:ml-0"
                />
              ))}
              <span className="text-sm text-muted-foreground ml-1">2,400+ active users</span>
            </div>
          </motion.div>
        </div>

        {/* Right form panel */}
        <div
          className="flex-1 flex items-center justify-center px-6 py-12 md:py-16"
          style={{ background: "var(--gradient-subtle)" }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="w-full"
            style={{ maxWidth }}
          >
            <div className="mb-8">
              <h1 className="text-[28px] font-bold text-foreground tracking-tight">{title}</h1>
              {subtitle && (
                <p className="mt-1.5 text-muted-foreground text-[15px]">{subtitle}</p>
              )}
            </div>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AuthSplitLayout;
