import { motion } from "framer-motion";
import { ShoppingBag, Store, Recycle, User } from "lucide-react";

export type UserRole = "CLIENT" | "VENDOR" | "RECYCLE_PARTNER";

interface RoleSelectorProps {
  selectedRole: UserRole | null;
  onSelect: (role: UserRole) => void;
}

const roles = [
  {
    id: "CLIENT" as UserRole,
    label: "Shopper",
    description: "Find deals on quality pre-loved items",
    icon: ShoppingBag,
  },
  {
    id: "VENDOR" as UserRole,
    label: "Vendor",
    description: "Sell your inventory before it goes to waste",
    icon: Store,
  },
  {
    id: "RECYCLE_PARTNER" as UserRole,
    label: "Recycle Partner",
    description: "Partner with vendors to recycle unsold goods",
    icon: Recycle,
  },
];

const RoleSelector = ({ selectedRole, onSelect }: RoleSelectorProps) => {
  return (
    <div className="grid gap-3">
      {roles.map((role) => {
        const isSelected = selectedRole === role.id;
        const Icon = role.icon;
        return (
          <motion.button
            key={role.id}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(role.id)}
            className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-200 ${
              isSelected
                ? "border-primary bg-accent"
                : "border-border bg-card hover:border-primary/30"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">{role.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{role.description}</div>
            </div>
            <div className="ml-auto">
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  isSelected ? "border-primary" : "border-muted-foreground/30"
                }`}
              >
                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};

export default RoleSelector;
