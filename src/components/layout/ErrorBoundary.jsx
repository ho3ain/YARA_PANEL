import { Component } from "react";
import { Box, Typography, Button } from "@mui/material";

import { captureRenderError } from "../../api/diagnostics";

/**
 * Error boundary for the shared shell: a crashed screen must show an honest
 * recovery state, never a white page and never silent swallowing.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // OPS-124.6: the crash becomes a structured diagnostic event (route,
    // message, component stack — no props, no payloads, no tokens).
    captureRenderError(error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            minHeight: "50vh",
            display: "flex",
            flexDirection: "column",
            gap: 2,
            alignItems: "center",
            justifyContent: "center",
            p: 4,
            textAlign: "center",
          }}
        >
          <Typography variant="h6" fontWeight={700}>
            خطای غیرمنتظره
          </Typography>
          <Typography variant="body2" color="text.secondary">
            مشکلی در نمایش این بخش پیش آمد.
          </Typography>
          <Button
            variant="contained"
            onClick={() => this.setState({ hasError: false })}
          >
            تلاش مجدد
          </Button>
        </Box>
      );
    }

    return this.props.children;
  }
}
