import { useApp } from '../../app/store';
import { ChevronDown } from '../icons';

export function Workout() {
  const { actions } = useApp();
  return (
    <main className="overlay">
      <button type="button" className="icon-btn" aria-label="מזער את האימון" onClick={actions.minimize}><ChevronDown /></button>
    </main>
  );
}
