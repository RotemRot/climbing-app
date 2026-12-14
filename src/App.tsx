import { AppProvider } from './app/store';
import { Shell } from './ui/Shell';

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
