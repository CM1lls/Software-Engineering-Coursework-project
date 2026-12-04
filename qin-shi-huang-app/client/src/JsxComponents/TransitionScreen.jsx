import '../StyleSheets/TransitionScreen.css';

export default function TransitionScreen({ active }) {
  return (
    <div
      className={`transition-overlay ${active ? 'active' : ''}`}
    />
  );
}