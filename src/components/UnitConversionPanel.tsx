import { useStore } from "@/store/useStore";
import { Plus, Trash2, ArrowRightLeft, Calculator, ArrowRight } from "lucide-react";
import { useState, useMemo } from "react";
import {
  validateConversion,
  getConversionPathDetails,
  getAllUnits,
} from "@/utils/unitConversion";
import type { ConversionPathResult } from "@/utils/unitConversion";

export default function UnitConversionPanel() {
  const conversions = useStore((s) => s.conversions);
  const addConversion = useStore((s) => s.addConversion);
  const deleteConversion = useStore((s) => s.deleteConversion);
  const [showAdd, setShowAdd] = useState(false);
  const [fromUnit, setFromUnit] = useState("");
  const [toUnit, setToUnit] = useState("");
  const [factor, setFactor] = useState("");
  const [addError, setAddError] = useState("");

  const [testQuantity, setTestQuantity] = useState("1");
  const [testFrom, setTestFrom] = useState("kg");
  const [testTo, setTestTo] = useState("mg");

  const allUnits = getAllUnits(conversions);

  const testQtyNum = parseFloat(testQuantity);
  const testHasQuantity = isFinite(testQtyNum);
  const testHasUnits = testFrom.trim() !== "" && testTo.trim() !== "";

  const testResult: ConversionPathResult | null = useMemo(() => {
    if (!testHasQuantity || !testHasUnits) return null;
    return getConversionPathDetails(testFrom.trim(), testTo.trim(), conversions);
  }, [testHasQuantity, testHasUnits, testFrom, testTo, conversions]);

  const testCalculatedValue = useMemo(() => {
    if (!testHasQuantity || !testResult) return null;
    return testQtyNum * testResult.totalFactor;
  }, [testHasQuantity, testQtyNum, testResult]);

  const handleAdd = () => {
    setAddError("");
    const factorNum = parseFloat(factor);
    const validation = validateConversion(
      fromUnit,
      toUnit,
      factorNum,
      conversions
    );
    if (!validation.valid) {
      setAddError(validation.error ?? "输入无效");
      return;
    }
    addConversion(fromUnit.trim(), toUnit.trim(), factorNum);
    setFromUnit("");
    setToUnit("");
    setFactor("");
    setShowAdd(false);
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-sm font-semibold text-gold-500 flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4" />
          单位换算规则
        </h3>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gold-500 hover:text-gold-400 border border-gold-700/50 hover:border-gold-500/50 rounded transition-colors"
        >
          <Plus className="w-3 h-3" />
          新增
        </button>
      </div>

      <div className="mb-4 p-3 bg-charcoal-800/80 border border-gold-900/30 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="w-3.5 h-3.5 text-gold-400" />
          <span className="text-xs font-semibold text-gold-400">换算试算</span>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-2">
          <input
            type="number"
            step="any"
            placeholder="数量"
            value={testQuantity}
            onChange={(e) => setTestQuantity(e.target.value)}
            className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 placeholder:text-charcoal-400 focus:outline-none focus:border-gold-500"
          />
          <select
            value={testFrom}
            onChange={(e) => setTestFrom(e.target.value)}
            className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 focus:outline-none focus:border-gold-500"
          >
            {allUnits.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
            className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 focus:outline-none focus:border-gold-500"
          >
            {allUnits.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        {!testHasQuantity ? (
          <div className="text-[11px] text-charcoal-500">请输入换算数量</div>
        ) : testResult && testCalculatedValue !== null ? (
          <div className="space-y-1">
            <div className="text-xs text-charcoal-200">
              <span className="text-charcoal-400">结果：</span>
              <span className="text-gold-300 font-semibold">
                {testQtyNum} {testFrom.trim()}
              </span>
              <span className="text-charcoal-400 mx-1">=</span>
              <span className="text-gold-200 font-bold">
                {Number.isInteger(testCalculatedValue)
                  ? testCalculatedValue
                  : testCalculatedValue.toFixed(6)}
              </span>{" "}
              <span className="text-gold-300 font-semibold">{testTo.trim()}</span>
            </div>
            {testResult.path.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 text-[11px]">
                <span className="text-charcoal-400">路径：</span>
                <span className="text-gold-400">{testFrom.trim()}</span>
                {testResult.path.map((step, i) => (
                  <span key={i} className="flex items-center gap-1">
                    <ArrowRight className="w-3 h-3 text-charcoal-500" />
                    <span className="text-gold-400">{step.toUnit}</span>
                    <span className="text-charcoal-500">
                      (×
                      {Number.isInteger(step.factor)
                        ? step.factor
                        : step.factor.toFixed(4)}
                      )
                    </span>
                  </span>
                ))}
              </div>
            )}
            {testResult.path.length === 0 && (
              <div className="text-[11px] text-charcoal-500">相同单位，无需换算</div>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-charcoal-500">
            无法从 {testFrom.trim()} 换算到 {testTo.trim()}，请补充规则
          </div>
        )}
      </div>

      {showAdd && (
        <div className="mb-3 p-3 bg-charcoal-800 border border-gold-900/20 rounded-lg">
          <div className="grid grid-cols-3 gap-2 mb-2">
            <input
              type="text"
              placeholder="源单位"
              value={fromUnit}
              onChange={(e) => {
                setFromUnit(e.target.value);
                setAddError("");
              }}
              className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 placeholder:text-charcoal-400 focus:outline-none focus:border-gold-500"
            />
            <input
              type="text"
              placeholder="目标单位"
              value={toUnit}
              onChange={(e) => {
                setToUnit(e.target.value);
                setAddError("");
              }}
              className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 placeholder:text-charcoal-400 focus:outline-none focus:border-gold-500"
            />
            <input
              type="number"
              step="any"
              placeholder="换算系数"
              value={factor}
              onChange={(e) => {
                setFactor(e.target.value);
                setAddError("");
              }}
              className="px-2 py-1.5 bg-charcoal-700 border border-charcoal-600 rounded text-xs text-charcoal-50 placeholder:text-charcoal-400 focus:outline-none focus:border-gold-500"
            />
          </div>
          {addError && (
            <div className="mb-2 text-xs text-danger">{addError}</div>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleAdd}
              className="flex-1 py-1.5 bg-gold-600 hover:bg-gold-500 text-charcoal-900 rounded text-xs font-semibold transition-colors"
            >
              确定
            </button>
            <button
              onClick={() => {
                setShowAdd(false);
                setAddError("");
              }}
              className="flex-1 py-1.5 bg-charcoal-700 hover:bg-charcoal-600 text-charcoal-200 rounded text-xs transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1 max-h-[400px] overflow-y-auto">
        {conversions.map((conv) => (
          <div
            key={conv.id}
            className="group flex items-center gap-2 p-2 hover:bg-charcoal-800/60 rounded transition-colors"
          >
            <span className="text-xs text-charcoal-100 flex-1">
              1{" "}
              <span className="text-gold-400 font-medium">{conv.fromUnit}</span>
              {" = "}
              <span className="text-gold-300 font-semibold">
                {conv.factor}
              </span>{" "}
              <span className="text-gold-400 font-medium">{conv.toUnit}</span>
            </span>
            <button
              onClick={() => deleteConversion(conv.id)}
              className="opacity-0 group-hover:opacity-100 p-1 text-charcoal-400 hover:text-danger rounded transition-all"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
