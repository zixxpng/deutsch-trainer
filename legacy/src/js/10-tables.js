/* ===== grammar tables ===== */
const CI={N:0,A:1,D:2,G:3}, CN=["Nominativ","Akkusativ","Dativ","Genitiv"], GN=["maskulin","feminin","neutral","Plural"];
const DER=[["der","die","das","die"],["den","die","das","die"],["dem","der","dem","den"],["des","der","des","der"]];
const SIG=[["er","e","es","e"],["en","e","es","e"],["em","er","em","en"],["es","er","es","er"]];
const EIN=[["","e","","e"],["en","e","","e"],["em","er","em","en"],["es","er","es","er"]];
const STRONG=[["er","e","es","e"],["en","e","es","e"],["em","er","em","en"],["en","er","en","er"]];
const weakEnd=(ci,gi)=>(gi<3&&(ci===0||(ci===1&&gi>0)))?"e":"en";

