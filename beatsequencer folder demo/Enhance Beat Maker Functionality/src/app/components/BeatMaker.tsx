import { useState, useEffect, useRef } from 'react';
import svgPaths from "../../imports/svg-yzq4klnm83";
import { saveBeat, loadLatestBeat } from "../beatPersistence";

// Drum sound synthesis using Web Audio API
const createDrumSounds = (audioContext: AudioContext) => {
  const playKick = () => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    osc.frequency.setValueAtTime(150, audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    gain.gain.setValueAtTime(1, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + 0.5);
  };

  const playSnare = () => {
    const noise = audioContext.createBufferSource();
    const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.2, audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    for (let i = 0; i < output.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    noise.buffer = noiseBuffer;
    
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 1000;
    
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(1, audioContext.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    
    noise.start(audioContext.currentTime);
  };

  const playHiHat = (open: boolean) => {
    const fundamental = 40;
    const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
    
    const gain = audioContext.createGain();
    gain.connect(audioContext.destination);
    
    ratios.forEach(ratio => {
      const osc = audioContext.createOscillator();
      osc.type = 'square';
      
      const bandpass = audioContext.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = fundamental * ratio;
      bandpass.Q.value = 1;
      
      osc.connect(bandpass);
      bandpass.connect(gain);
      
      osc.frequency.value = fundamental * ratio;
      osc.start(audioContext.currentTime);
      osc.stop(audioContext.currentTime + (open ? 0.5 : 0.05));
    });
    
    const highpass = audioContext.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 7000;
    
    gain.gain.setValueAtTime(open ? 0.3 : 0.5, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + (open ? 0.5 : 0.05));
  };

  const playClap = () => {
    const noise = audioContext.createBufferSource();
    const noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.05, audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    for (let i = 0; i < output.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    noise.buffer = noiseBuffer;
    
    const noiseFilter = audioContext.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1500;
    
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(1, audioContext.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    
    // Play 3 times for clap effect
    noise.start(audioContext.currentTime);
    
    const noise2 = audioContext.createBufferSource();
    noise2.buffer = noiseBuffer;
    noise2.connect(noiseFilter);
    noise2.start(audioContext.currentTime + 0.01);
    
    const noise3 = audioContext.createBufferSource();
    noise3.buffer = noiseBuffer;
    noise3.connect(noiseFilter);
    noise3.start(audioContext.currentTime + 0.02);
  };

  return {
    playKick,
    playSnare,
    playHiHat,
    playClap
  };
};

const INSTRUMENTS = ['kick', 'snare', 'openHat', 'closedHat', 'clap'] as const;
const STEPS = 16;

export function BeatMaker() {
  const [grid, setGrid] = useState<boolean[][]>(
    INSTRUMENTS.map(() => Array(STEPS).fill(false))
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [tempo, setTempo] = useState(120);
  const [tempoInput, setTempoInput] = useState('120');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const drumSoundsRef = useRef<ReturnType<typeof createDrumSounds> | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    // Initialize audio context on first user interaction
    const initAudio = () => {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
        drumSoundsRef.current = createDrumSounds(audioContextRef.current);
      }
    };
    
    document.addEventListener('click', initAudio, { once: true });
    return () => document.removeEventListener('click', initAudio);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      const stepDuration = (60 / tempo) * 1000 / 4; // 16th notes
      
      intervalRef.current = window.setInterval(() => {
        setCurrentStep((prev) => {
          const nextStep = (prev + 1) % STEPS;
          
          // Play sounds for active steps
          if (drumSoundsRef.current && audioContextRef.current) {
            grid.forEach((track, instrumentIndex) => {
              if (track[nextStep]) {
                switch (instrumentIndex) {
                  case 0: // kick
                    drumSoundsRef.current!.playKick();
                    break;
                  case 1: // snare
                    drumSoundsRef.current!.playSnare();
                    break;
                  case 2: // open hat
                    drumSoundsRef.current!.playHiHat(true);
                    break;
                  case 3: // closed hat
                    drumSoundsRef.current!.playHiHat(false);
                    break;
                  case 4: // clap
                    drumSoundsRef.current!.playClap();
                    break;
                }
              }
            });
          }
          
          return nextStep;
        });
      }, stepDuration);
      
      return () => {
        if (intervalRef.current !== null) {
          clearInterval(intervalRef.current);
        }
      };
    } else {
      setCurrentStep(-1);
    }
  }, [isPlaying, tempo, grid]);

  const toggleStep = (instrumentIndex: number, stepIndex: number) => {
    setGrid((prevGrid) => {
      const newGrid = prevGrid.map((row) => [...row]);
      newGrid[instrumentIndex][stepIndex] = !newGrid[instrumentIndex][stepIndex];
      return newGrid;
    });
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleTempoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTempoInput(value);
    
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue > 0 && numValue <= 300) {
      setTempo(numValue);
    }
  };

  const handleNewBeat = () => {
    setGrid(INSTRUMENTS.map(() => Array(STEPS).fill(false)));
    setIsPlaying(false);
  };

  const handleSaveBeat = async () => {
    try {
      await saveBeat({ grid, tempo });
      alert('Beat saved!'); // TODO: replace with toast/sonner for nicer UX
    } catch (error) {
      console.error("Failed to save beat:", error);
      alert('Failed to save beat. Please try again.');
    }
  };

  const handleOpenBeat = async () => {
    try {
      const beat = await loadLatestBeat();
      if (!beat) {
        alert('No saved beat found!');
        return;
      }

      setGrid(beat.grid);
      setTempo(beat.tempo);
      setTempoInput(beat.tempo.toString());
      setIsPlaying(false);
      alert('Beat loaded!');
    } catch (error) {
      console.error("Failed to load beat:", error);
      alert('Failed to load beat. Please try again.');
    }
  };

  const instrumentNames = ['Kick', 'Snare', 'Open Hi-hat', 'Closed Hi-hat', 'Clap'];

  return (
    <div className="bg-[#0a0a0c] min-h-screen w-full">
      {/* Navbar */}
      <div className="bg-[#18181b] relative shrink-0 w-full">
        <div className="flex flex-row items-center justify-end overflow-clip rounded-[inherit] size-full">
          <div className="content-stretch flex items-center justify-end px-[40px] py-[24px] relative w-full">
            <div className="content-stretch flex gap-[8px] items-center justify-end relative shrink-0">
              <div className="bg-[#8200db] content-stretch flex gap-[4px] items-center justify-center p-[8px] relative rounded-[8px] shrink-0 cursor-pointer hover:bg-[#9300f0] transition-colors">
                <div aria-hidden="true" className="absolute border border-[#ad46ff] border-solid inset-0 pointer-events-none rounded-[8px]" />
                <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f8fafc] text-[16px]">Sign Up</p>
              </div>
              <div className="content-stretch flex gap-[8px] items-center justify-center p-[8px] relative shrink-0 cursor-pointer hover:bg-[#27272a] transition-colors rounded-[8px]">
                <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f1f5f9] text-[16px]">Log In</p>
              </div>
            </div>
            <div className="-translate-x-1/2 -translate-y-1/2 absolute bg-[#8200db] content-stretch flex items-center justify-center left-1/2 px-[16px] py-[4px] top-[calc(50%+1px)]">
              <p className="font-['Inter:Black_Italic',sans-serif] font-black italic leading-[normal] relative shrink-0 text-[#f8fafc] text-[36px]">Super Beats</p>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="absolute border-[#3f3f47] border-b border-solid inset-0 pointer-events-none" />
      </div>

      {/* Main Content */}
      <div className="px-[40px] py-[40px]">
        {/* Playback Tools */}
        <div className="bg-[#18181b] relative rounded-tl-[12px] rounded-tr-[12px] shrink-0 w-full">
          <div className="overflow-clip rounded-[inherit] size-full">
            <div className="content-stretch flex items-start justify-between px-[40px] py-[16px] relative w-full">
              {/* Left Side */}
              <div className="content-stretch flex gap-[40px] items-center relative shrink-0">
                <div className="content-stretch flex gap-[8px] items-center relative shrink-0">
                  <p className="font-['Inter:Medium',sans-serif] font-medium leading-[normal] not-italic relative shrink-0 text-[#f1f5f9] text-[16px]">Tempo</p>
                  <div className="bg-[#27272a] content-stretch flex items-center justify-center px-[16px] py-[4px] relative rounded-[2px] shrink-0">
                    <div aria-hidden="true" className="absolute border border-[#3f3f47] border-solid inset-0 pointer-events-none rounded-[2px]" />
                    <input
                      type="text"
                      value={tempoInput}
                      onChange={handleTempoChange}
                      className="font-['Inter:Medium',sans-serif] font-medium leading-[normal] not-italic relative shrink-0 text-[#f1f5f9] text-[16px] bg-transparent border-none outline-none w-[50px] text-center"
                    />
                  </div>
                </div>
                <button
                  onClick={handlePlayPause}
                  className="bg-[#8200db] content-stretch flex gap-[4px] items-center justify-center p-[8px] relative rounded-[8px] shrink-0 cursor-pointer hover:bg-[#9300f0] transition-colors"
                >
                  <div aria-hidden="true" className="absolute border border-[#ad46ff] border-solid inset-0 pointer-events-none rounded-[8px]" />
                  <div className="overflow-clip relative shrink-0 size-[20px]">
                    <div className="absolute inset-[12.5%]">
                      <div className="absolute inset-[-5%]">
                        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16.5 16.5">
                          <g>
                            {isPlaying ? (
                              <>
                                <rect x="4" y="3" width="3" height="10.5" fill="#F8FAFC" />
                                <rect x="9.5" y="3" width="3" height="10.5" fill="#F8FAFC" />
                              </>
                            ) : (
                              <>
                                <path d={svgPaths.p3031a300} stroke="#F8FAFC" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                                <path d={svgPaths.p2aad7200} stroke="#F8FAFC" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                              </>
                            )}
                          </g>
                        </svg>
                      </div>
                    </div>
                  </div>
                  <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f8fafc] text-[16px]">
                    {isPlaying ? 'Pause' : 'Playback'}
                  </p>
                </button>
              </div>

              {/* Right Side */}
              <div className="content-stretch flex gap-[16px] items-center relative shrink-0">
                <button
                  onClick={handleSaveBeat}
                  className="content-stretch flex gap-[8px] items-center justify-center p-[8px] relative shrink-0 cursor-pointer hover:bg-[#27272a] transition-colors rounded-[8px]"
                >
                  <div className="bg-[#27272a] content-stretch flex items-center p-[4px] relative rounded-[4px] shrink-0">
                    <div aria-hidden="true" className="absolute border border-[#3f3f47] border-solid inset-0 pointer-events-none rounded-[4px]" />
                    <div className="overflow-clip relative rounded-[4px] shrink-0 size-[20px]">
                      <div className="absolute inset-[18.75%_9.38%]">
                        <div className="absolute inset-[-6%_-4.62%]">
                          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 17.75 14">
                            <path d={svgPaths.pb0ea00} stroke="#99A1AF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f1f5f9] text-[16px]">Save Beat</p>
                </button>
                <button
                  onClick={handleOpenBeat}
                  className="content-stretch flex gap-[8px] items-center justify-center p-[8px] relative shrink-0 cursor-pointer hover:bg-[#27272a] transition-colors rounded-[8px]"
                >
                  <div className="bg-[#27272a] content-stretch flex items-center p-[4px] relative rounded-[4px] shrink-0">
                    <div aria-hidden="true" className="absolute border border-[#3f3f47] border-solid inset-0 pointer-events-none rounded-[4px]" />
                    <div className="overflow-clip relative rounded-[4px] shrink-0 size-[20px]">
                      <div className="absolute inset-[15.63%_7.68%]">
                        <div className="absolute inset-[-5.45%_-4.43%]">
                          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 18.4272 15.25">
                            <path d={svgPaths.p14df6180} stroke="#99A1AF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f1f5f9] text-[16px]">Open Beat</p>
                </button>
                <button
                  onClick={handleNewBeat}
                  className="content-stretch flex gap-[8px] items-center justify-center p-[8px] relative shrink-0 cursor-pointer hover:bg-[#27272a] transition-colors rounded-[8px]"
                >
                  <div className="bg-[#27272a] content-stretch flex items-center p-[4px] relative rounded-[4px] shrink-0">
                    <div aria-hidden="true" className="absolute border border-[#3f3f47] border-solid inset-0 pointer-events-none rounded-[4px]" />
                    <div className="overflow-clip relative rounded-[4px] shrink-0 size-[20px]">
                      <div className="absolute inset-[9.38%_15.63%]">
                        <div className="absolute inset-[-4.62%_-5.45%]">
                          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15.25 17.75">
                            <path d={svgPaths.p2543cf1} stroke="#99A1AF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="font-['Geist:Medium',sans-serif] font-medium leading-[normal] relative shrink-0 text-[#f1f5f9] text-[16px]">New Beat</p>
                </button>
              </div>
            </div>
          </div>
          <div aria-hidden="true" className="absolute border-2 border-[#3f3f47] border-solid inset-0 pointer-events-none rounded-tl-[12px] rounded-tr-[12px]" />
        </div>

        {/* Sequencer Grid */}
        <div className="bg-[#18181b] border-2 border-t-0 border-[#3f3f47] rounded-bl-[12px] rounded-br-[12px] px-[40px] py-[32px]">
          <div className="flex gap-[24px]">
            {/* Track Titles */}
            <div className="content-stretch flex flex-col gap-[8px] shrink-0">
              <div className="content-stretch flex items-center justify-center p-[8px]">
                <p className="font-['Inter:Medium',sans-serif] font-medium leading-[normal] not-italic text-[#3f3f47] text-[20px]">Tracks</p>
              </div>
              {instrumentNames.map((name) => (
                <div key={name} className="content-stretch flex items-center p-[8px] h-[56px]">
                  <p className="font-['Inter:Medium',sans-serif] font-medium leading-[normal] not-italic text-[#9f9fa9] text-[20px]">{name}</p>
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="flex-1">
              {/* Step Numbers */}
              <div className="content-stretch flex gap-[16px] items-center pb-[8px]">
                {Array.from({ length: STEPS }, (_, i) => (
                  <div key={i} className="w-[40px] flex items-center justify-center">
                    <p className="font-['Inter:Medium',sans-serif] font-medium leading-[normal] not-italic text-[#3f3f47] text-[14px]">
                      {i + 1}
                    </p>
                  </div>
                ))}
              </div>

              {/* Instrument Rows */}
              {grid.map((track, instrumentIndex) => (
                <div key={instrumentIndex} className="content-stretch flex gap-[16px] items-center py-[8px]">
                  {track.map((isActive, stepIndex) => (
                    <button
                      key={stepIndex}
                      onClick={() => toggleStep(instrumentIndex, stepIndex)}
                      className={`relative rounded-[8px] shrink-0 size-[40px] cursor-pointer transition-all hover:scale-105 ${
                        isActive 
                          ? 'bg-[#8200db] hover:bg-[#9300f0]' 
                          : stepIndex % 2 === 0
                          ? 'bg-[#3f3f47] hover:bg-[#4a5565]'
                          : 'bg-[#18181b] hover:bg-[#27272a]'
                      } ${
                        currentStep === stepIndex && isPlaying
                          ? 'ring-2 ring-[#ad46ff] scale-110'
                          : ''
                      }`}
                    >
                      <div aria-hidden="true" className="absolute border border-[#4a5565] border-solid inset-0 pointer-events-none rounded-[8px]" />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
