import { Link } from "react-router-dom";
import { Leaf, ArrowRight, ShoppingBag, Store, Recycle } from "lucide-react";
import { motion } from "framer-motion";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--gradient-brand)" }}>
              <Leaf className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">BeforeItGoes</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/signin" className="text-muted-foreground hover:text-foreground transition-colors">
              Sign In
            </Link>
            <Link to="/signup" className="btn-primary !w-auto !py-2 !px-5 inline-block text-center no-underline">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-4 py-20 md:py-32 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-6">
            <Leaf className="w-4 h-4" />
            Reducing waste, together
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight mb-6">
            Give products a second life<br />
            <span className="text-primary">before it goes</span> to waste
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Connect vendors with conscious shoppers and recycling partners. Save money, reduce waste, and build a sustainable future.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup" className="btn-primary !w-auto !px-8 inline-flex items-center justify-center gap-2">
              Create your account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/signin" className="btn-secondary !w-auto !px-8 inline-block text-center">
              Sign in
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Roles overview */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: ShoppingBag, title: "Shoppers", desc: "Find incredible deals on quality items from local vendors before they go to waste." },
            { icon: Store, title: "Vendors", desc: "List surplus inventory, reduce waste, and reach conscious consumers in your area." },
            { icon: Recycle, title: "Recycle Partners", desc: "Partner with vendors to responsibly recycle and repurpose unsold goods." },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.5 }}
              className="auth-card text-center"
            >
              <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center bg-accent">
                <item.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Index;
