import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { User, Bell, Settings, LogOut, X, CreditCard, Clock, MessageSquare, Scale, Landmark } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

import { categoryMeta } from "@/lib/notificationTypes";
import { useNotifications } from "@/hooks/useNotifications";
import { useIsInApp } from "@/hooks/useIsInApp";
import { formatDistanceToNow } from "date-fns";

interface DashboardHeaderProps {
  title: string;
}

const DashboardHeader = ({ title }: DashboardHeaderProps) => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const inApp = useIsInApp();
  const [notificationOpen, setNotificationOpen] = useState(false);
  const { items, unreadCount, markAllRead, markRead } = useNotifications();
  const notifications = items.map((n) => ({
    ...n,
    read: !!n.read_at,
    time: formatDistanceToNow(new Date(n.created_at), { addSuffix: true }),
  }));

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out successfully");
    navigate("/");
  };

  const openNotification = (n: { id: string; link: string | null }) => {
    markRead(n.id);
    setNotificationOpen(false);
    if (n.link) navigate(n.link);
  };

  const getNotificationIcon = (type: string) => {
    const M = categoryMeta(type);
    return <M.icon className="h-4 w-4" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-10 flex items-center justify-between"
    >
      {/* Avatar Dropdown. The mobile app has its own bar, so this menu is website-only. */}
      {!inApp && <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button aria-label="Open user menu" className="-m-1 flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent">
            <User className="h-5 w-5 text-foreground" />
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={() => navigate("/profile")} className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            Settings

          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/resources/child-maintenance-guide-app")} className="cursor-pointer">
            <MessageSquare className="mr-2 h-4 w-4" />
            Family Finances Guide
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/cost-of-conflict")} className="cursor-pointer">
            <Scale className="mr-2 h-4 w-4" />
            Cost of conflict
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>}

      <h1 className="text-lg font-semibold text-foreground">{title}</h1>

      {/* Notifications. The mobile app has its own bar, so the bell is website-only. */}
      {!inApp && <Popover open={notificationOpen} onOpenChange={setNotificationOpen} modal>
        <PopoverTrigger asChild>
          <button aria-label="Open notifications" className="relative -m-1 flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <span aria-hidden="true" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent">
            <Bell className="h-5 w-5 text-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0" role="dialog" aria-modal="true" aria-labelledby="notifications-heading">
          <div className="flex items-center justify-between border-b border-border p-4">
            <h3 id="notifications-heading" className="font-semibold text-foreground">Notifications</h3>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={() => setNotificationOpen(false)}
              className="-m-2 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No notifications yet</p>
              </div>
            ) : (
              <div>
                {notifications.map((notification) => (
                  <button
                    type="button"
                    key={notification.id}
                    onClick={() => openNotification(notification)}
                    className={`flex w-full gap-3 text-left border-b border-border p-4 last:border-0 ${
                      !notification.read ? "bg-accent/50" : ""
                    }`}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${categoryMeta(notification.type).cls}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${categoryMeta(notification.type).cls}`}>{categoryMeta(notification.type).label}</span>
                      <p className="text-sm font-medium text-foreground">{notification.title}</p>
                      <p className="text-sm text-muted-foreground">{notification.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{notification.time}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {true && (
            <div className="flex gap-2 border-t border-border p-3">
              <Button variant="ghost" className="flex-1 text-sm" onClick={() => { setNotificationOpen(false); navigate("/notifications"); }}>
                Alert settings

              </Button>
              <Button variant="ghost" className="flex-1 text-sm" onClick={markAllRead} disabled={unreadCount === 0}>
                Mark all as read
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>}
    </motion.div>
  );
};

export default DashboardHeader;
