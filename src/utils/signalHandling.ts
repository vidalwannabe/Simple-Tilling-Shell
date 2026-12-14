type ObjectWithSignals = {
    connect: (..._args: any[]) => number;
    disconnect: (_id: number) => void;
};

export default class SignalHandling {
    private readonly _connections = new Map<ObjectWithSignals, number[]>();

    public connect(
        obj: ObjectWithSignals,
        key: string,
        fun: (..._args: never[]) => void,
    ) {
        const id = obj.connect(key, fun);
        const ids = this._connections.get(obj);
        if (ids) ids.push(id);
        else this._connections.set(obj, [id]);
        return id;
    }

    public disconnect(obj?: ObjectWithSignals): boolean {
        if (obj) {
            const ids = this._connections.get(obj);
            if (!ids) return false;
            this._connections.delete(obj);
            for (const id of ids) obj.disconnect(id);
            return true;
        }

        const hadConnections = this._connections.size > 0;
        for (const source of this._connections.keys()) this.disconnect(source);
        return hadConnections;
    }
}
