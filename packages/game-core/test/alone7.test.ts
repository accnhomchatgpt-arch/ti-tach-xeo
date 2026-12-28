import { aloneTests, TEAMS } from './alone.ts'
// Màn nhiều trạng thái nhất, chia theo đội để chạy song song.
aloneTests(['control'], TEAMS.slice(2, 4))
