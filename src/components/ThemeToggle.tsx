import { Moon, Sun } from 'lucide-react';
import { toggleTheme } from '../theme';

export function ThemeToggle() {
  return (
    <button onClick={toggleTheme} className="p-2 rounded-xl hallmark-btn-subtle" aria-label="Switch light or dark theme" title="Light or dark">
      <Sun className="w-4 h-4 hidden dark:block" />
      <Moon className="w-4 h-4 dark:hidden" />
    </button>
  );
}
