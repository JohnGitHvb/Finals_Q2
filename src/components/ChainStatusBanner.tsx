import { useTodos } from "../context/TodoContext";

export default function ChainStatusBanner() {
  const { chainValid } = useTodos();

  if (chainValid !== false) return null;

  return (
    <div className="chain-tampered-banner" role="alert" aria-live="assertive">
      <span className="chain-tampered-icon">⛔</span>
      <span className="chain-tampered-text">
        CHAIN TAMPERED — Data integrity compromised. The blockchain ledger has
        been altered outside the accepted write protocol.
      </span>
    </div>
  );
}
