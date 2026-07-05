import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

// Fetch top 50 coins from CoinGecko
export const fetchCoins = createAsyncThunk("crypto/fetchCoins", async () => {
  const response = await fetch(
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=1h,24h,7d"
  );
  if (!response.ok) throw new Error("Failed to fetch coins");
  return response.json();
});

export const fetchCoinDetail = createAsyncThunk("crypto/fetchCoinDetail", async (id) => {
  const response = await fetch(
    `https://api.coingecko.com/api/v3/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`
  );
  if (!response.ok) throw new Error("Failed to fetch coin detail");
  return response.json();
});

const cryptoSlice = createSlice({
  name: "crypto",
  initialState: {
    coins: [],
    filteredCoins: [],
    selectedCoin: null,
    loading: false,
    detailLoading: false,
    error: null,
    searchQuery: "",
    sortBy: "market_cap_rank",
    sortDir: "asc",
    currency: "usd",
    lastUpdated: null,
  },
  reducers: {
    setSearch(state, action) {
      state.searchQuery = action.payload;
      const q = action.payload.toLowerCase();
      state.filteredCoins = q
        ? state.coins.filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              c.symbol.toLowerCase().includes(q)
          )
        : state.coins;
    },
    setSort(state, action) {
      const { field } = action.payload;
      if (state.sortBy === field) {
        state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      } else {
        state.sortBy = field;
        state.sortDir = field === "market_cap_rank" ? "asc" : "desc";
      }
      const dir = state.sortDir === "asc" ? 1 : -1;
      const sorted = [...state.filteredCoins].sort((a, b) => {
        const av = a[field] ?? 0;
        const bv = b[field] ?? 0;
        return (av > bv ? 1 : -1) * dir;
      });
      state.filteredCoins = sorted;
    },
    clearSelectedCoin(state) {
      state.selectedCoin = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCoins.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCoins.fulfilled, (state, action) => {
        state.loading = false;
        state.coins = action.payload;
        const q = state.searchQuery.toLowerCase();
        state.filteredCoins = q
          ? action.payload.filter(
              (c) =>
                c.name.toLowerCase().includes(q) ||
                c.symbol.toLowerCase().includes(q)
            )
          : action.payload;
        state.lastUpdated = Date.now();
      })
      .addCase(fetchCoins.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchCoinDetail.pending, (state) => {
        state.detailLoading = true;
      })
      .addCase(fetchCoinDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedCoin = action.payload;
      })
      .addCase(fetchCoinDetail.rejected, (state) => {
        state.detailLoading = false;
      });
  },
});

export const { setSearch, setSort, clearSelectedCoin } = cryptoSlice.actions;
export default cryptoSlice.reducer;