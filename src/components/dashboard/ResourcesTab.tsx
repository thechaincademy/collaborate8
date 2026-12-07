import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { BookOpen, Calculator, ChevronRight, HeartHandshake, MessageCircle, ShieldAlert } from "lucide-react";
import DashboardHeader from "./DashboardHeader";
import { useIsInApp } from "@/hooks/useIsInApp";
import resourcesImage from "@/assets/resources-learning-hd.jpg";

const resources = [
  {
    icon: MessageCircle,
    title: "Let's chat tool",
    description: "An interactive guide for both parents to reach agreement on key issues",
    category: "Tool",
    link: "/resources/lets-chat-tool"
  },
  {
    icon: Calculator,
    title: "Child Maintenance Calculator",
    description: "Work out a fair amount using the UK standard formula",
    category: "Tool",
    link: "/app/child-maintenance-calculator"
  },
  {
    icon: BookOpen,
    title: "Family Finances Guide",
    description: "Child maintenance, communication, tax and benefits",
    category: "Guide",
    link: "/resources/child-maintenance-guide-app"
  },
  {
    icon: ShieldAlert,
    title: "Get help if you feel unsafe",
    description: "Emergency services on 999, NCDV freephone 0800 970 2070, and legal aid",
    category: "Support",
    link: "/get-help"
  },
];


const ResourcesTab = () => {
  const navigate = useNavigate();
  const inApp = useIsInApp();
  return (
    <div className="px-6 pt-12">
      <DashboardHeader title="Resources" />

      {/* Intro */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-8"
      >
        <h2 className="mb-2 text-2xl font-bold text-foreground">
          Helpful information
        </h2>
        <p className="text-muted-foreground">
          Guides, tips, and resources for managing finances as separated parents.
        </p>
      </motion.div>

      {/* Resources List */}
      <div className="mb-8 space-y-3">
        {resources.map((resource, index) => (
          <motion.button
            key={resource.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + index * 0.1 }}
            onClick={() => resource.link && navigate(resource.link)}
            className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <resource.icon className="h-6 w-6 text-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">{resource.title}</p>
              <p className="text-sm text-muted-foreground">{resource.description}</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </motion.button>
        ))}
        {!inApp && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + resources.length * 0.1 }}
            onClick={() => navigate("/families-change/")}
            className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <HeartHandshake className="h-6 w-6 text-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">Families Change pledge</p>
              <p className="text-sm text-muted-foreground">Make a Families Change pledge with Collabor8 and National Family Mediation.</p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </motion.button>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="mb-24 overflow-hidden rounded-3xl border border-border bg-card"
      >
        <img
          src={resourcesImage}
          alt="Parents reading with child"
          width={1920}
          height={1920}
          loading="lazy"
          className="h-48 w-full object-cover"
        />
      </motion.div>
    </div>
  );
};

export default ResourcesTab;
