// A single owner for resources allocated by one WebGL world. Dispose in reverse
// acquisition order, including after a partially failed initialisation.
export function createWorldLifetime(report = error => console.warn('3D cleanup failed', error)) {
    const cleanups = [], owned = new Set();
    let closed = false;
    function run(action) {
        try { action(); } catch (error) { try { report(error); } catch {} }
    }
    function defer(action) {
        if (typeof action !== 'function') throw new TypeError('Expected cleanup function');
        if (closed) run(action); else cleanups.push(action);
    }
    function track(resource) {
        if (!resource || typeof resource.dispose !== 'function') throw new TypeError('Expected disposable resource');
        if (closed) throw new Error('World already disposed');
        if (!owned.has(resource)) {
            owned.add(resource);
            defer(() => resource.dispose());
        }
        return resource;
    }
    function listen(target, type, listener, options) {
        if (closed) throw new Error('World already disposed');
        target.addEventListener(type, listener, options);
        defer(() => target.removeEventListener(type, listener, options));
    }
    function dispose() {
        if (closed) return;
        closed = true;
        while (cleanups.length) run(cleanups.pop());
        owned.clear();
    }
    // Fail at most once, even when several callbacks from the same world are queued.
    // Cleanup precedes the UI recovery callback, which may call dispose again.
    function fail(error, onFailure) {
        if (closed) return;
        dispose();
        onFailure(error);
    }
    function guard(action, onFailure) {
        return (...args) => {
            if (closed) return;
            try { return action(...args); }
            catch (error) { fail(error, onFailure); }
        };
    }
    return {get closed(){return closed}, defer, track, listen, dispose, fail, guard};
}
