import { SegmentedControl } from "@/components/ui/segmented-control"

const RATES = [
    { value: 0.5, label: "0.5×" },
    { value: 1, label: "1×" },
    { value: 1.5, label: "1.5×" },
    { value: 2, label: "2×" }
] as const

type Props = {
    rate: number
    onChange: (rate: number) => void
    disabled?: boolean
}

export function RateControl({ rate, onChange, disabled }: Props) {
    return (
        <SegmentedControl
            label="Playback rate"
            options={RATES}
            value={rate}
            onChange={onChange}
            disabled={disabled}
        />
    )
}
