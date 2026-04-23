import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, MapPin, Phone, Building2, Mail, Lock, User } from "lucide-react";
import AuthSplitLayout from "@/components/auth/AuthSplitLayout";
import StepIndicator from "@/components/auth/StepIndicator";
import RoleSelector, { type UserRole } from "@/components/auth/RoleSelector";
import ImageUploadArea from "@/components/auth/ImageUploadArea";
import { toast } from "sonner";

const SignUpPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<UserRole | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [storeImages, setStoreImages] = useState<File[]>([]);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    businessName: "",
    businessAddress: "",
    businessType: "",
    description: "",
    address: "",
  });

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const canProceedStep1 =
    role && form.firstName && form.lastName && form.email && form.password && form.confirmPassword;

  const handleNext = () => {
    if (!canProceedStep1) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setStep(1);
  };

  const handleSubmit = () => {
    toast.success("Account created! Please verify your email.");
    navigate("/verify", { state: { email: form.email } });
  };

  const stepLabels = ["Your details", role === "CLIENT" ? "Preferences" : "Business info"];
  const formMaxWidth = step === 1 && role !== "CLIENT" ? "520px" : "460px";

  return (
    <AuthSplitLayout
      title="Create your account"
      subtitle="Join BeforeItGoes and make a difference"
      maxWidth={formMaxWidth}
      brandHeading="Start making\nan impact today."
      brandSubtext="Whether you're a shopper, vendor, or recycling partner — there's a place for you in the circular economy."
    >
      <StepIndicator currentStep={step} totalSteps={2} labels={stepLabels} />

      <div className="auth-card">
        <AnimatePresence mode="wait">
          {step === 0 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              {/* Role selection */}
              <div className="mb-6">
                <label className="auth-label mb-3">I want to join as</label>
                <RoleSelector selectedRole={role} onSelect={setRole} />
              </div>

              {/* Personal info */}
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="auth-label">First name *</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                    <input
                      className="auth-input pl-11"
                      placeholder="Jane"
                      value={form.firstName}
                      onChange={(e) => update("firstName", e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="auth-label">Last name *</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                    <input
                      className="auth-input pl-11"
                      placeholder="Doe"
                      value={form.lastName}
                      onChange={(e) => update("lastName", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="mb-5">
                <label className="auth-label">Email *</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                  <input
                    type="email"
                    className="auth-input pl-11"
                    placeholder="jane@example.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </div>
              </div>

              <div className="mb-5">
                <label className="auth-label">Phone number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                  <input
                    type="tel"
                    className="auth-input pl-11"
                    placeholder="+1 (555) 000-0000"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="auth-label">Password *</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                    <input
                      type={showPassword ? "text" : "password"}
                      className="auth-input pl-11 pr-11"
                      placeholder="Min 8 characters"
                      value={form.password}
                      onChange={(e) => update("password", e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors duration-200"
                    >
                      {showPassword ? <EyeOff className="w-[16px] h-[16px]" /> : <Eye className="w-[16px] h-[16px]" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="auth-label">Confirm *</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
                    <input
                      type="password"
                      className="auth-input pl-11"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={(e) => update("confirmPassword", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleNext}
                disabled={!canProceedStep1}
                className="btn-primary flex items-center justify-center gap-2"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25 }}
            >
              <button
                onClick={() => setStep(0)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 mb-6"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              {role === "CLIENT" && <ClientFields form={form} update={update} />}
              {role === "VENDOR" && (
                <VendorFields form={form} update={update} storeImages={storeImages} setStoreImages={setStoreImages} />
              )}
              {role === "RECYCLE_PARTNER" && (
                <RecyclePartnerFields form={form} update={update} storeImages={storeImages} setStoreImages={setStoreImages} />
              )}

              <button onClick={handleSubmit} className="btn-primary mt-6">
                Create Account
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{" "}
          <Link to="/signin" className="text-primary font-medium hover:text-primary/80 transition-colors duration-200">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
};

/* ——— Role-specific form sections ——— */

const ClientFields = ({ form, update }: { form: any; update: (f: string, v: string) => void }) => (
  <div>
    <h3 className="text-sm font-semibold text-foreground mb-4">Almost there! Just a couple more details.</h3>
    <div className="mb-4">
      <label className="auth-label">Delivery address</label>
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
        <input
          className="auth-input pl-11"
          placeholder="123 Main St, City, State"
          value={form.address}
          onChange={(e) => update("address", e.target.value)}
        />
      </div>
    </div>
  </div>
);

const VendorFields = ({
  form,
  update,
  storeImages,
  setStoreImages,
}: {
  form: any;
  update: (f: string, v: string) => void;
  storeImages: File[];
  setStoreImages: (f: File[]) => void;
}) => (
  <div className="space-y-5">
    <h3 className="text-sm font-semibold text-foreground">Tell us about your business</h3>
    <div>
      <label className="auth-label">Business name *</label>
      <div className="relative">
        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
        <input
          className="auth-input pl-11"
          placeholder="Acme Retail Co."
          value={form.businessName}
          onChange={(e) => update("businessName", e.target.value)}
        />
      </div>
    </div>
    <div>
      <label className="auth-label">Business address *</label>
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
        <input
          className="auth-input pl-11"
          placeholder="Business location"
          value={form.businessAddress}
          onChange={(e) => update("businessAddress", e.target.value)}
        />
      </div>
    </div>
    <div>
      <label className="auth-label">Business type</label>
      <select
        className="auth-input"
        value={form.businessType}
        onChange={(e) => update("businessType", e.target.value)}
      >
        <option value="">Select type…</option>
        <option value="retail">Retail</option>
        <option value="wholesale">Wholesale</option>
        <option value="restaurant">Restaurant / Food</option>
        <option value="fashion">Fashion / Apparel</option>
        <option value="other">Other</option>
      </select>
    </div>
    <div>
      <label className="auth-label">Brief description</label>
      <textarea
        className="auth-input min-h-[80px] resize-none"
        placeholder="What does your business sell?"
        value={form.description}
        onChange={(e) => update("description", e.target.value)}
      />
    </div>
    <ImageUploadArea
      label="Store / Product photos"
      description="Show off your store or products"
      files={storeImages}
      onFilesChange={setStoreImages}
    />
  </div>
);

const RecyclePartnerFields = ({
  form,
  update,
  storeImages,
  setStoreImages,
}: {
  form: any;
  update: (f: string, v: string) => void;
  storeImages: File[];
  setStoreImages: (f: File[]) => void;
}) => (
  <div className="space-y-5">
    <h3 className="text-sm font-semibold text-foreground">Tell us about your recycling operation</h3>
    <div>
      <label className="auth-label">Organization name *</label>
      <div className="relative">
        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
        <input
          className="auth-input pl-11"
          placeholder="Green Recyclers Inc."
          value={form.businessName}
          onChange={(e) => update("businessName", e.target.value)}
        />
      </div>
    </div>
    <div>
      <label className="auth-label">Facility address *</label>
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-muted-foreground/60" />
        <input
          className="auth-input pl-11"
          placeholder="Facility location"
          value={form.businessAddress}
          onChange={(e) => update("businessAddress", e.target.value)}
        />
      </div>
    </div>
    <div>
      <label className="auth-label">Materials you process</label>
      <select
        className="auth-input"
        value={form.businessType}
        onChange={(e) => update("businessType", e.target.value)}
      >
        <option value="">Select category…</option>
        <option value="textiles">Textiles</option>
        <option value="food">Food / Organic</option>
        <option value="electronics">Electronics</option>
        <option value="general">General goods</option>
        <option value="mixed">Mixed materials</option>
      </select>
    </div>
    <div>
      <label className="auth-label">About your operation</label>
      <textarea
        className="auth-input min-h-[80px] resize-none"
        placeholder="Describe your recycling capabilities…"
        value={form.description}
        onChange={(e) => update("description", e.target.value)}
      />
    </div>
    <ImageUploadArea
      label="Facility / Certification photos"
      description="Show your facility or certifications"
      files={storeImages}
      onFilesChange={setStoreImages}
    />
  </div>
);

export default SignUpPage;
