class Timer {
	static async wait(ms: number): Promise<void> {
		await new Promise(resolve => {
			setTimeout(resolve, ms);
		});
	}
}

export default Timer;
