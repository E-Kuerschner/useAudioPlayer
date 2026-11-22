/**
 * The shared tail of every sound's Web Audio graph:
 *
 *   [source] -> GainNode (volume) -> GainNode (mute) -> destination
 *
 * Both source strategies (decoded buffers and streaming media elements) connect into this chain,
 * so volume, mute and fades behave identically and use sample-accurate AudioParam automation.
 * Keeping volume and mute on separate nodes lets a fade continue untouched while muted.
 */
export class OutputChain {
    private readonly volumeNode: GainNode
    private readonly muteNode: GainNode

    constructor(
        private readonly context: AudioContext,
        volume: number,
        muted: boolean
    ) {
        this.volumeNode = context.createGain()
        this.muteNode = context.createGain()
        this.volumeNode.gain.value = volume
        this.muteNode.gain.value = muted ? 0 : 1
        this.volumeNode.connect(this.muteNode)
        this.muteNode.connect(context.destination)
    }

    /** The node sources connect to */
    public get input(): AudioNode {
        return this.volumeNode
    }

    public setVolume(volume: number): void {
        const { gain } = this.volumeNode
        const now = this.context.currentTime
        // explicit automation is required; assigning gain.value is ignored while a ramp is scheduled
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(volume, now)
    }

    public rampVolume(from: number, to: number, durationMs: number): void {
        const { gain } = this.volumeNode
        const now = this.context.currentTime
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(from, now)
        gain.linearRampToValueAtTime(to, now + durationMs / 1000)
    }

    public setMuted(muted: boolean): void {
        this.muteNode.gain.setValueAtTime(muted ? 0 : 1, this.context.currentTime)
    }

    public disconnect(): void {
        this.volumeNode.disconnect()
        this.muteNode.disconnect()
    }
}
