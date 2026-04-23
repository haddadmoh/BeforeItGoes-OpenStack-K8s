interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}

const StepIndicator = ({ currentStep, totalSteps, labels }: StepIndicatorProps) => {
  return (
    <div className="flex flex-col items-center gap-3 mb-8">
      <div className="flex items-center gap-2">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className={i <= currentStep ? "stepper-dot-active" : "stepper-dot-inactive"}
          />
        ))}
      </div>
      {labels && labels[currentStep] && (
        <span className="text-xs font-medium text-muted-foreground">
          Step {currentStep + 1} of {totalSteps} — {labels[currentStep]}
        </span>
      )}
    </div>
  );
};

export default StepIndicator;
