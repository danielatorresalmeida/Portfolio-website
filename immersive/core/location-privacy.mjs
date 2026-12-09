// Coordinates remain in page memory. Network queries use only a coarse grid.
export function approximateLocation(latitude, longitude) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude)>90 || Math.abs(longitude)>180) return null;
    return {latitude:Math.round(latitude*10)/10 || 0,longitude:Math.round(longitude*10)/10 || 0};
}
export function locationKey(location) {
    const coarse=location&&approximateLocation(location.latitude,location.longitude);
    return coarse?`${coarse.latitude},${coarse.longitude}`:'';
}
// Cancellation invalidates the token even if the underlying API ignores abort.
export function createRequestSlot() {
    let current=null;
    const cancel=()=>{const old=current;current=null;old?.abort();};
    return {
        get busy(){return current!==null;},
        begin(){cancel();current=new AbortController();return current;},
        active(token){return current===token&&!token.signal.aborted;},
        owns(token){return current===token;},
        finish(token){if(current===token)current=null;},
        cancel
    };
}
export function rememberZone(cache,key,zone,limit=16) {
    if(!key)return;
    cache.delete(key);cache.set(key,zone);
    while(cache.size>limit)cache.delete(cache.keys().next().value);
}
