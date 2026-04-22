import { activeUsers, deployRegion, errorRate, healthScore } from '../state/signals';

export function SignalsPanel() {
  return (
    <section className="card">
      <h2>3) Atomic State with Signals</h2>
      <p>
        Signals update only subscribers that read them, reducing broad re-renders common in heavy global stores.
      </p>

      <div className="grid">
        <label>
          Active users: <strong>{activeUsers}</strong>
          <input
            type="range"
            min={10}
            max={300}
            value={activeUsers.value}
            onChange={(event) => {
              activeUsers.value = Number(event.target.value);
            }}
          />
        </label>

        <label>
          Error rate: <strong>{(errorRate.value * 100).toFixed(2)}%</strong>
          <input
            type="range"
            min={0}
            max={0.05}
            step={0.001}
            value={errorRate.value}
            onChange={(event) => {
              errorRate.value = Number(event.target.value);
            }}
          />
        </label>

        <label>
          Region
          <select
            value={deployRegion.value}
            onChange={(event) => {
              deployRegion.value = event.target.value as typeof deployRegion.value;
            }}
          >
            <option value="us-east">us-east</option>
            <option value="eu-west">eu-west</option>
            <option value="ap-south">ap-south</option>
          </select>
        </label>
      </div>

      <p>
        Computed health score: <strong>{healthScore}</strong>/100 in <strong>{deployRegion}</strong>
      </p>
    </section>
  );
}
