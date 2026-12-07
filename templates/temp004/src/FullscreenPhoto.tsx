import {AbsoluteFill, Img} from 'remotion';

export function FullscreenBackdrop({source}: {source: string}) {
  return (
    <Img
      src={source}
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: 'scale(1.14)',
        filter: 'blur(42px)',
        opacity: 0.65,
      }}
    />
  );
}

export function FullscreenPhoto({source}: {source: string}) {
  return (
    <AbsoluteFill style={{backgroundColor: '#fff', overflow: 'hidden'}}>
      <FullscreenBackdrop source={source} />
      <Img
        src={source}
        style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%',
          objectFit: 'contain', objectPosition: 'center',
        }}
      />
    </AbsoluteFill>
  );
}
