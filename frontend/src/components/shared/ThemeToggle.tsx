import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../features/theme/ThemeContext';

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
      className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${className}`}
    >
      {theme === 'dark' ? (
        <>
          <Sun size={15} />
          <span>Açık Tema</span>
        </>
      ) : (
        <>
          <Moon size={15} />
          <span>Koyu Tema</span>
        </>
      )}
    </button>
  );
}
