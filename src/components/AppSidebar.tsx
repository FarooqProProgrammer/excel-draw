import { UserButton } from '@clerk/react';
import { Link } from 'react-router';
import { LayoutTemplate, PenLine, Plus } from 'lucide-react';
import { useSession } from '../auth/session';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from './ui/sidebar';
import { Wordmark } from './Wordmark';

interface Props {
  view: 'drawings' | 'templates';
  count?: number;
  busy: boolean;
  onNew: () => void;
}

export function AppSidebar({ view, count, busy, onNew }: Props) {
  const { userId, isLoaded } = useSession();
  const { setOpenMobile } = useSidebar();
  const nav = [
    { id: 'drawings', to: '/dashboard', label: 'Drawings', icon: PenLine, badge: count },
    { id: 'templates', to: '/dashboard?view=templates', label: 'Templates', icon: LayoutTemplate },
  ];

  return (
    <Sidebar>
      <SidebarHeader className="gap-4 p-3">
        <div className="px-2 pt-1">
          <Wordmark />
        </div>
        <Button size="lg" disabled={busy} onClick={onNew}>
          <Plus /> New drawing
        </Button>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map(({ id, to, label, icon: Icon, badge }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton isActive={view === id} onClick={() => setOpenMobile(false)} render={<Link to={to} aria-current={view === id ? 'page' : undefined} />}>
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                  {badge !== undefined && <SidebarMenuBadge>{badge}</SidebarMenuBadge>}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="flex-row items-center justify-between gap-2 border-t p-3">
        {userId ? (
          <UserButton showName />
        ) : isLoaded ? (
          <Button variant="outline" nativeButton={false} render={<Link to="/sign-in" />}>Sign in</Button>
        ) : (
          <span className="size-8" />
        )}
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  );
}
