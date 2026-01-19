import { useEffect, useRef } from "react";

type StreamingOutputProps = {
  text: string;
};

const StreamingOutput = ({ text }: StreamingOutputProps) => {
  const ref = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  }, [text]);

  return (
    <div className="panel">
      <h2>Streaming output</h2>
      <pre ref={ref} className="streaming-output">
        {text || "—"}
      </pre>
    </div>
  );
};

export default StreamingOutput;
