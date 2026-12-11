import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed the database");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const movies = [
  { id: "10000000-0000-4000-8000-000000000001", title: "The Last Lantern", description: "A lighthouse keeper discovers a message that changes a quiet coastal town.", genre: "Drama", language: "English", duration: 112, rating: 8.1, releaseDate: new Date(Date.now() - 45 * 86_400_000) },
  { id: "10000000-0000-4000-8000-000000000002", title: "Orbit of Tomorrow", description: "A small research crew races to bring an isolated space station home.", genre: "Sci-Fi", language: "English", duration: 126, rating: 7.8, releaseDate: new Date(Date.now() - 14 * 86_400_000) },
  { id: "10000000-0000-4000-8000-000000000003", title: "Monsoon Letters", description: "Two strangers exchange letters during a season of unexpected rain.", genre: "Romance", language: "Hindi", duration: 104, rating: 7.5, releaseDate: new Date(Date.now() + 21 * 86_400_000) },
];

async function main() {
  for (const movie of movies) await prisma.movie.upsert({ where: { id: movie.id }, create: movie, update: movie });

  const theatres = [
    { id: "20000000-0000-4000-8000-000000000001", name: "CineBook Central", address: "14 Market Road", city: "Delhi" },
    { id: "20000000-0000-4000-8000-000000000002", name: "CineBook Riverside", address: "22 River Walk", city: "Mumbai" },
  ];
  for (const theatre of theatres) await prisma.theatre.upsert({ where: { id: theatre.id }, create: theatre, update: theatre });

  const screens = [
    { id: "30000000-0000-4000-8000-000000000001", name: "Screen 1", theatreId: theatres[0]!.id },
    { id: "30000000-0000-4000-8000-000000000002", name: "Screen 2", theatreId: theatres[1]!.id },
  ];
  for (const screen of screens) {
    await prisma.screen.upsert({ where: { id: screen.id }, create: screen, update: screen });
    for (const row of ["A", "B", "C", "D"]) {
      for (let number = 1; number <= 8; number += 1) {
        const seatNumber = `${row}${number}`;
        await prisma.seat.upsert({
          where: { screenId_seatNumber: { screenId: screen.id, seatNumber } },
          create: { screenId: screen.id, seatNumber, seatType: row === "A" ? "PREMIUM" : "STANDARD" },
          update: { seatType: row === "A" ? "PREMIUM" : "STANDARD" },
        });
      }
    }
  }

  const firstShow = new Date();
  firstShow.setUTCDate(firstShow.getUTCDate() + 1);
  firstShow.setUTCHours(13, 30, 0, 0);
  const secondShow = new Date(firstShow.getTime() + 3 * 60 * 60 * 1000);
  const showtimes = [
    { id: "40000000-0000-4000-8000-000000000001", movieId: movies[0]!.id, screenId: screens[0]!.id, startTime: firstShow, price: "250.00" },
    { id: "40000000-0000-4000-8000-000000000002", movieId: movies[1]!.id, screenId: screens[1]!.id, startTime: secondShow, price: "300.00" },
  ];
  for (const showtime of showtimes) {
    const duration = movies.find(({ id }) => id === showtime.movieId)!.duration;
    await prisma.showtime.upsert({
      where: { id: showtime.id },
      create: { ...showtime, endTime: new Date(showtime.startTime.getTime() + duration * 60_000) },
      update: { ...showtime, endTime: new Date(showtime.startTime.getTime() + duration * 60_000) },
    });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
