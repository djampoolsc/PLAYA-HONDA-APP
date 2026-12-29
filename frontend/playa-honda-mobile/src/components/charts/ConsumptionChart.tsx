import { formatMonthShort, formatNumber } from '../../utils/format';
import './ConsumptionChart.css';

export interface ConsumptionChartDatum {
  monthKey: string;
  period: string;
  consumption: number;
  unit: string;
}

interface ConsumptionChartProps {
  title: string;
  subtitle: string;
  data: ConsumptionChartDatum[];
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
  tone: 'water' | 'electricity';
}

/**
 * Gráfico de barras de consumo con estilo Liquid Glass.
 * Cada barra se puede tocar para filtrar el historial por ese mes.
 */
const ConsumptionChart: React.FC<ConsumptionChartProps> = ({
  title,
  subtitle,
  data,
  selectedMonth,
  onSelectMonth,
  tone,
}) => {
  const maxValue = Math.max(...data.map((item) => item.consumption), 1);
  const unit = data[0]?.unit ?? '';
  // Evita que las etiquetas de los meses se superpongan cuando hay muchos meses.
  const labelStep = Math.max(1, Math.ceil(data.length / 8));

  return (
    <div className="ph-card ph-chart-card">
      <div className="ph-chart-head">
        <div>
          <h3 className="ph-chart-title">{title}</h3>
          <p className="ph-chart-subtitle">{subtitle}</p>
        </div>
        {data.length > 0 && (
          <span className="ph-badge ph-chart-badge">
            Máx. {formatNumber(maxValue)} {unit}
          </span>
        )}
      </div>

      <div className="ph-chart-bars" role="group" aria-label={`Gráfico de consumo de ${title.toLowerCase()}`}>
        {data.map((item, index) => {
          const isSelected = selectedMonth === item.monthKey;
          const height = Math.max(8, Math.round((item.consumption / maxValue) * 100));
          const showMonth = isSelected || index % labelStep === 0 || index === data.length - 1;
          return (
            <button
              key={item.monthKey}
              type="button"
              className={`ph-chart-col${isSelected ? ' ph-chart-col--selected' : ''}`}
              aria-label={`${item.period}: ${formatNumber(item.consumption)} ${item.unit}`}
              aria-pressed={isSelected}
              onClick={() => onSelectMonth(isSelected ? 'todos' : item.monthKey)}
            >
              <span className="ph-chart-value">{isSelected ? formatNumber(item.consumption) : ''}</span>
              <span className="ph-chart-track">
                <span
                  className={`ph-chart-bar ph-chart-bar--${tone}`}
                  style={{ height: `${height}%` }}
                  aria-hidden="true"
                />
              </span>
              <span className="ph-chart-month">{showMonth ? formatMonthShort(item.monthKey) : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ConsumptionChart;
