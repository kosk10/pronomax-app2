/**
 * PronomaxAPI - Connecteur API modulaire (API-Football, Football-Data, TheSportsDB ou API REST personnalisée)
 */
var API_KEY_STORE = "pronomax_api_cfg";
var APICFG = (function () {
  var def = {
    provider: "api-football",
    baseUrl: "https://v3.football.api-sports.io",
    customEndpoint: "",
    apiKey: "",
    authHeader: "x-apisports-key",
    autoSync: false
  };
  try {
    var s = JSON.parse(localStorage.getItem(API_KEY_STORE) || "{}");
    for (var k in s) def[k] = s[k];
  } catch (e) {}
  return def;
})();

function apiSaveCfg() {
  try { localStorage.setItem(API_KEY_STORE, JSON.stringify(APICFG)); } catch (e) {}
}

var PronomaxAPI = {
  buildHeaders: function () {
    var h = { "Accept": "application/json" };
    if (!APICFG.apiKey) return h;
    if (APICFG.provider === "api-football") {
      h["x-apisports-key"] = APICFG.apiKey;
    } else if (APICFG.provider === "football-data") {
      h["X-Auth-Token"] = APICFG.apiKey;
    } else {
      var hn = (APICFG.authHeader || "Authorization").trim();
      h[hn] = hn.toLowerCase() === "authorization" && APICFG.apiKey.indexOf("Bearer ") !== 0
        ? "Bearer " + APICFG.apiKey
        : APICFG.apiKey;
    }
    return h;
  },

  getEndpointForDate: function (dateStr) {
    if (APICFG.provider === "custom" || APICFG.provider === "linebet") {
      return (APICFG.customEndpoint || "").replace("{date}", dateStr);
    }
    if (APICFG.provider === "api-football") {
      return "https://v3.football.api-sports.io/fixtures?date=" + encodeURIComponent(dateStr);
    }
    if (APICFG.provider === "football-data") {
      return "https://api.football-data.org/v4/matches?dateFrom=" + dateStr + "&dateTo=" + dateStr;
    }
    return "https://www.thesportsdb.com/api/v1/json/" + encodeURIComponent(APICFG.apiKey || "123") + "/eventsday.php?d=" + dateStr + "&s=Soccer";
  },

  normalizeResponse: function (json) {
    var list = [];
    if (Array.isArray(json)) list = json;
    else if (json && Array.isArray(json.Value)) list = json.Value;
    else if (json && Array.isArray(json.items)) list = json.items;
    else if (json && Array.isArray(json.response)) list = json.response;
    else if (json && Array.isArray(json.matches)) list = json.matches;
    else if (json && Array.isArray(json.events)) list = json.events;
    else if (json && Array.isArray(json.data)) list = json.data;

    return list.map(function (it, idx) {
      // Format API-Football v3
      if (it.fixture && it.teams) {
        var st = it.fixture.status && it.fixture.status.short;
        var done = st === "FT" || st === "AET" || st === "PEN";
        return {
          id: "api_" + it.fixture.id,
          league: (it.league && it.league.name) || "Programmes du jour",
          date: (it.fixture.date || "").slice(0, 16),
          home: it.teams.home && it.teams.home.name || "",
          away: it.teams.away && it.teams.away.name || "",
          hl: it.teams.home && it.teams.home.logo || "",
          al: it.teams.away && it.teams.away.logo || "",
          rh: done && it.goals ? it.goals.home : "",
          ra: done && it.goals ? it.goals.away : "",
          d: it.stats || null,
          o: it.odds || null
        };
      }
      // Format Football-Data v4
      if (it.homeTeam && it.awayTeam) {
        var ft = it.status === "FINISHED";
        return {
          id: "fd_" + (it.id || idx),
          league: (it.competition && it.competition.name) || "Programmes du jour",
          date: (it.utcDate || "").slice(0, 16),
          home: it.homeTeam.shortName || it.homeTeam.name || "",
          away: it.awayTeam.shortName || it.awayTeam.name || "",
          hl: it.homeTeam.crest || "",
          al: it.awayTeam.crest || "",
          rh: ft && it.score && it.score.fullTime ? it.score.fullTime.home : "",
          ra: ft && it.score && it.score.fullTime ? it.score.fullTime.away : "",
          d: it.stats || null,
          o: it.odds || null
        };
      }
      // Format TheSportsDB
      if (it.strHomeTeam && it.strAwayTeam) {
        return {
          id: "tsdb_" + (it.idEvent || idx),
          league: it.strLeague || "Programmes du jour",
          date: (it.dateEvent || "") + "T" + (it.strTime || "20:00").slice(0, 5),
          home: it.strHomeTeam,
          away: it.strAwayTeam,
          hl: it.strHomeTeamBadge || "",
          al: it.strAwayTeamBadge || "",
          rh: it.intHomeScore != null && it.intHomeScore !== "" ? +it.intHomeScore : "",
          ra: it.intAwayScore != null && it.intAwayScore !== "" ? +it.intAwayScore : "",
          d: null,
          o: null
        };
      }
      // Format Linebet / BetB2B (O1, O2, L, S, E)
      if (it.O1 && it.O2) {
        var dt = it.S ? new Date(it.S * 1000).toISOString().slice(0, 16) : (it.date || "");
        var odds = null;
        if (Array.isArray(it.E)) {
          var o1 = (it.E.filter(function (x) { return x.T === 1; })[0] || {}).C;
          var ox = (it.E.filter(function (x) { return x.T === 2; })[0] || {}).C;
          var o2 = (it.E.filter(function (x) { return x.T === 3; })[0] || {}).C;
          if (o1 && ox && o2) odds = [o1, ox, o2];
        }
        return {
          id: "lb_" + (it.I || it.CI || idx),
          league: it.L || it.LE || "Programmes du jour",
          date: dt,
          home: it.O1,
          away: it.O2,
          hl: it.O1IMG || "",
          al: it.O2IMG || "",
          rh: it.SC && it.SC.FS && it.SC.FS.S1 != null ? it.SC.FS.S1 : "",
          ra: it.SC && it.SC.FS && it.SC.FS.S2 != null ? it.SC.FS.S2 : "",
          d: it.d || null,
          o: odds || it.odds || null
        };
      }
      // Format JSON personnalisé Pronomax
      return {
        id: it.id || ("cust_" + Date.now() + "_" + idx),
        league: it.league || "Programmes du jour",
        date: it.date || "",
        home: it.home || "",
        away: it.away || "",
        hl: it.hl || "",
        al: it.al || "",
        rh: it.rh != null ? it.rh : "",
        ra: it.ra != null ? it.ra : "",
        d: it.d || null,
        o: it.o || null
      };
    }).filter(function (x) { return x.home && x.away; });
  },

  testConnection: function (dateStr) {
    var url = this.getEndpointForDate(dateStr);
    if (!url) return Promise.reject(new Error("Renseignez d'abord l'URL de votre API."));
    var t0 = Date.now();
    return fetch(url, { headers: this.buildHeaders() }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " " + r.statusText);
      return r.json().then(function (j) {
        var items = PronomaxAPI.normalizeResponse(j);
        return { ms: Date.now() - t0, count: items.length, url: url };
      });
    });
  },

  syncDate: function (dateStr) {
    var url = this.getEndpointForDate(dateStr);
    if (!url) return Promise.reject(new Error("URL API manquante."));
    return fetch(url, { headers: this.buildHeaders() }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (j) {
      var items = PronomaxAPI.normalizeResponse(j);
      var added = 0, updated = 0;
      items.forEach(function (it) {
        var ex = M.filter(function (m) {
          return m.id === it.id || (nz(m.home) === nz(it.home) && nz(m.away) === nz(it.away) && (m.date || "").slice(0, 10) === (it.date || "").slice(0, 10));
        })[0];
        if (ex) {
          if (it.rh !== "" && it.ra !== "") { ex.rh = it.rh; ex.ra = it.ra; updated++; }
          if (it.hl && !ex.hl) ex.hl = it.hl;
          if (it.al && !ex.al) ex.al = it.al;
          if (it.d) { applyData(ex, it.d, it.o); updated++; }
          else if (it.o && pend(ex)) { applyOdds(ex, it.o); updated++; }
        } else {
          var m = {
            id: it.id, league: it.league, date: it.date, home: it.home, away: it.away,
            hl: it.hl || "", al: it.al || "", ph: 1, pa: 0, tip: "auto", tips: "", odd: "",
            rh: it.rh, ra: it.ra, pub: true, auto: true
          };
          if (it.d) applyData(m, it.d, it.o);
          else if (it.o) applyOdds(m, it.o);
          M.push(m);
          added++;
        }
      });
      save();
      purgePast();
      return { total: items.length, added: added, updated: updated };
    });
  },
  exportLinebetPayload: function (dateStr) {
    var d = dateStr || dayOff(0);
    var mapMkt = function (p) {
      var k = String(p || "").toUpperCase().replace(".", "");
      if (k === "V1" || k === "1") return { market: "1X2", pick: "V1" };
      if (k === "V2" || k === "2") return { market: "1X2", pick: "V2" };
      if (k === "N" || k === "X") return { market: "1X2", pick: "X" };
      if (k === "X1" || k === "1X") return { market: "Double chance", pick: "1X" };
      if (k === "X2" || k === "2X") return { market: "Double chance", pick: "2X" };
      if (k === "12") return { market: "Double chance", pick: "12" };
      if (k === "GG") return { market: "Deux équipes vont marquer", pick: "Oui" };
      return { market: "Total", pick: p };
    };
    return {
      platform: "linebet",
      date: d,
      cotepro: CP.filter(function (c) { return c.date === d; }).map(function (c) {
        return { title: c.title, codelb: c.codelb || "", selections: c.rows.map(function (r) { var m = mapMkt(r.p); return { home: r.h, away: r.a, market: m.market, pick: m.pick, odd: r.o || null }; }) };
      }),
      promax: PM.filter(function (c) { return c.date === d; }).map(function (c) {
        return { title: c.title, codelb: c.codelb || "", selections: c.rows.map(function (r) { return { home: r.h, away: r.a, market: "Score exact", pick: String(r.s).replace(/\s*[-:]\s*/, " - "), odd: r.o || null }; }) };
      }),
      winwin: WW.filter(function (c) { return c.date === d; }).map(function (c) {
        return { title: c.title, codelb: c.codelb || "", selections: c.rows.map(function (r) { return { team: r.t, vs: r.v || "", market: "1X2", pick: "V1/V2", odd: r.o || null }; }) };
      })
    };
  }
};
