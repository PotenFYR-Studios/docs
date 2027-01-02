// Run with Node and FFmpeg. The two stills also serve readers who disable GIF playback.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { renameSync } from "node:fs";

const folder = process.argv[2] ?? "docs/assets";
const output = join(folder, "walkthrough.tmp.gif");
const frame = "scale=960:600:force_original_aspect_ratio=decrease,pad=960:600:(ow-iw)/2:(oh-ih)/2:color=0x09111e,setsar=1";
// Keep long pauses as frame durations. Only encode the two eased slides.
const filter = [
  `[0:v]${frame}[a]`, `[1:v]${frame}[b]`,
  "[a][b]hstack,tpad=stop_mode=clone:stop=24,crop=960:600:'480*(1-cos(PI*n/12))':0,setpts='(N/20+if(gt(N,0),3,0)+if(gt(N,12),3,0))/TB',split[frames][colors]",
  "[colors]palettegen[palette]",
  "[frames][palette]paletteuse=dither=bayer:bayer_scale=4",
].join(";");
execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "20", "-i", join(folder, "preview.png"),
  "-framerate", "20", "-i", join(folder, "detail.png"), "-filter_complex", filter,
  "-fps_mode", "vfr", "-loop", "0", "-final_delay", "5", output], { stdio: "inherit" });
renameSync(output, join(folder, "walkthrough.gif"));
